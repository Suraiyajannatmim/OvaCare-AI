// Captures every application state used by the walkthrough video and the user manuals.
// Usage: python3 -m http.server 8080 (repo root), then
//        node docs/video/capture.mjs <outDir> [baseUrl]
// Everything shown is the guest demo or a mocked sign-up form, filled with fictional data.
import {chromium} from 'playwright';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const out=path.resolve(process.argv[2]||'video-capture');
const base=(process.argv[3]||'http://127.0.0.1:8080/').replace(/\/?$/,'/');
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const DSF=2;
const PERSON={name:'Ayesha Rahman',email:'ayesha.rahman@example.com'};
await mkdir(out,{recursive:true});
const browser=await chromium.launch();
const manifest={};

/* ---------------- helpers ---------------- */
function makeSnap(page,{mobile=false}={}){
  const fixedSel=mobile?'.live-shell-nav':'.app-sidebar';
  const rectOf=async loc=>{const b=await loc.boundingBox();return b?[b.x*DSF,b.y*DSF,b.width*DSF,b.height*DSF]:null};
  return async function snap(name,{mode='view',boxes={},hideTour=false,keepStatus=false}={}){
    await page.waitForTimeout(250);
    if(!keepStatus)await page.evaluate(()=>{const s=document.querySelector('#live-status');if(s){s.textContent='';s.dataset.error='false'}});
    if(hideTour)await page.addStyleTag({content:'.tour-layer{display:none!important}'});
    const meta={name,mode,mobile,dsf:DSF,viewport:page.viewportSize(),boxes:{},fixed:null};
    if(mode==='page'){
      await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(150);
      const fixed=page.locator(fixedSel).first();
      const fr=await fixed.isVisible().catch(()=>false)?await rectOf(fixed):null;
      if(fr){await page.screenshot({path:path.join(out,name+'.fixed.png'),clip:{x:fr[0]/DSF,y:fr[1]/DSF,width:fr[2]/DSF,height:fr[3]/DSF}});meta.fixed={file:name+'.fixed.png',rect:fr}}
      for(const [k,sel] of Object.entries(boxes)){const loc=typeof sel==='string'?page.locator(sel).first():sel;const r=await rectOf(loc).catch(()=>null);
        if(!r){console.warn('missing box',name,k);continue}
        const inFixed=await loc.evaluate((n,s)=>!!n.closest(s),fixedSel).catch(()=>false);meta.boxes[k]={r,fixed:inFixed}}
      const style=await page.addStyleTag({content:fixedSel+'{visibility:hidden!important}'});
      await page.screenshot({path:path.join(out,name+'.png'),fullPage:true});
      await style.evaluate(n=>n.remove());
      meta.height=await page.evaluate(()=>document.documentElement.scrollHeight)*DSF;
    }else{
      for(const [k,sel] of Object.entries(boxes)){const loc=typeof sel==='string'?page.locator(sel).first():sel;const r=await rectOf(loc).catch(()=>null);if(!r){console.warn('missing box',name,k);continue}meta.boxes[k]={r,fixed:true}}
      await page.screenshot({path:path.join(out,name+'.png')});
      meta.height=meta.viewport.height*DSF;
    }
    manifest[name]=meta;
    await writeFile(path.join(out,name+'.json'),JSON.stringify(meta,null,1));
    console.log('captured',name);
  };
}
async function demoPage(viewport,{mobile=false,tour='done',lang='en'}={}){
  const context=await browser.newContext({viewport,deviceScaleFactor:DSF,serviceWorkers:'block',isMobile:mobile,hasTouch:mobile,locale:'en-GB',timezoneId:'Asia/Dhaka'});
  await context.addInitScript(([t,l])=>{try{if(!sessionStorage.getItem('cap')){sessionStorage.setItem('cap','1');if(t)localStorage.setItem('ovacare-tour-v1',t);else localStorage.removeItem('ovacare-tour-v1');localStorage.setItem('ovacare-ui-language',l)}}catch{}},[tour,lang]);
  await context.route('**/*',r=>{const u=new URL(r.request().url());return u.hostname==='127.0.0.1'||u.hostname==='localhost'?r.continue():r.abort()});
  const page=await context.newPage();page.on('pageerror',e=>console.warn('pageerror',e.message));
  page.on('dialog',d=>d.accept());
  return {context,page,snap:makeSnap(page,{mobile})};
}
const go=async(page,hash)=>{await page.evaluate(h=>{location.hash=h},hash);await page.waitForTimeout(1300)};
const btn=(page,name,exact=true)=>page.getByRole('button',{name,exact});
async function renameDemo(page){
  await go(page,'account');
  const name=page.getByLabel('Full name',{exact:true});await name.fill(PERSON.name);
  await btn(page,'Save health profile').click();await page.waitForTimeout(800);
}

/* ---------------- 1. Registration (mocked service, fictional data) ---------------- */
{
  const smoke=await readFile(path.join(repo,'tests/live-smoke.mjs'),'utf8');
  const mock=smoke.slice(smoke.indexOf('const mock=`')+12,smoke.indexOf('`;',smoke.indexOf('const mock=`')));
  const context=await browser.newContext({viewport:{width:1440,height:810},deviceScaleFactor:DSF,serviceWorkers:'block'});
  await context.addInitScript(()=>{try{localStorage.setItem('ovacare-tour-v1','done')}catch{}});
  const page=await context.newPage();
  await page.route('https://esm.sh/@supabase/supabase-js@2.49.4',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:mock}));
  await page.route('**/*',r=>{const u=new URL(r.request().url());return u.hostname==='127.0.0.1'?r.continue():r.fallback()});
  const snap=makeSnap(page);
  await page.goto(base+'live.html');await page.getByRole('heading',{name:'Sign in to OvaCare'}).waitFor();
  await snap('signin',{boxes:{hero:'.auth-hero',create:btn(page,'Create account'),demo:btn(page,'Try Demo — no account needed'),howto:'.auth-help-link'}});
  await btn(page,'Create account').click();await page.getByRole('heading',{name:'Create your OvaCare account'}).waitFor();
  await page.getByLabel('Email',{exact:true}).fill(PERSON.email);
  await page.getByLabel('Password',{exact:true}).fill('demo-only-1234');
  await page.getByLabel('Confirm password',{exact:true}).fill('demo-only-1234');
  await page.getByLabel('Full name',{exact:true}).fill(PERSON.name);
  await page.getByLabel('Date of birth',{exact:true}).fill('2001-06-15');
  for(const [label,value] of [['Height (cm)','158'],['Weight (kg)','61']]){const f=page.getByLabel(label,{exact:true});if(await f.count())await f.fill(value)}
  await snap('signup',{mode:'page',boxes:{email:page.getByLabel('Email',{exact:true}),name:page.getByLabel('Full name',{exact:true}),dob:page.getByLabel('Date of birth',{exact:true}),register:btn(page,'Register account'),form:'form.live-card'}});
  await context.close();
}

/* ---------------- 2. Desktop demo journey ---------------- */
{
  const {context,page,snap}=await demoPage({width:1440,height:810},{tour:null});
  await page.goto(base+'live.html?demo=1#account');await page.waitForTimeout(1800);
  await renameDemo(page);
  await snap('account',{mode:'page',boxes:{help:'.help-account-card',profile:'.live-grid > *:first-child'}});
  await go(page,'home');
  await page.getByRole('dialog',{name:'Welcome to OvaCare'}).waitFor();await page.waitForTimeout(400);
  await snap('tour1',{boxes:{pop:'.tour-pop',start:btn(page,'Start the tour')}});
  await btn(page,'Start the tour').click();await page.waitForTimeout(700);
  await snap('tour2',{boxes:{pop:'.tour-pop',spot:'.tour-spotlight',next:btn(page,'Next')}});
  for(let i=0;i<3;i++){await btn(page,'Next').click();await page.waitForTimeout(500)}
  await snap('tour5',{boxes:{pop:'.tour-pop',spot:'.tour-spotlight'}});
  await btn(page,'Skip tour').click();await page.waitForTimeout(400);
  await page.evaluate(()=>scrollTo(0,0));
  await snap('home',{mode:'page',boxes:{checkin:'.checkin-bar',cycle:'.dash-cycle-card',evidence:'.home-priority > :nth-child(2)',next:'.home-next-care',tools:'.home-tool-groups',visit:'.home-visit-action',week:'.weekly-card, .home-care-grid + * + *',helpstrip:'.home-help-strip',helpbtn:'.help-launch',lang:'.ui-language-toggle',nav:'.live-nav-primary',navextra:'.live-nav-extra'}});
  // Help Center
  await go(page,'help');
  await snap('help',{mode:'page',boxes:{search:'.help-search',quick:'.help-quick',video:'.help-video',features:'.help-features',faq:'.help-faq',safety:'.help-safety',navhelp:'.live-nav-item[data-nav-id="help"]'}});
  await page.getByRole('searchbox',{name:'Search help'}).fill('report');await page.waitForTimeout(300);
  await snap('help-search',{boxes:{search:'.help-search',first:'.help-feature:not([hidden])'}});
  await page.getByRole('searchbox',{name:'Search help'}).fill('');
  // PCOS screening
  await go(page,'assessment');
  const answers=[[/Are you experiencing sudden severe pelvic pain/,'no'],[/Is pregnancy possible/,'no'],[/How long since your first period/,'adult_3plus'],[/Are you currently tracking natural menstrual cycles/,'natural'],[/Which pattern best describes your periods/,'long'],[/Have you had any interval longer than 90 days/,'yes'],[/Do you notice unwanted coarse facial or body hair/,'yes'],[/Do you have persistent acne or scalp hair thinning/,'no'],[/Has a clinician already diagnosed/,'no']];
  for(const [label,v] of answers)await page.getByLabel(label).selectOption(v);
  await snap('assess-form',{mode:'page',boxes:{safety:page.getByLabel(answers[0][0]),pattern:page.getByLabel(answers[4][0]),gap:page.getByLabel(answers[5][0]),review:btn(page,'Review my answers'),note:'.pcos-form, form'}});
  await btn(page,'Review my answers').click();await page.locator('.pcos-output').waitFor();await page.waitForTimeout(400);
  await page.locator('.pcos-output').scrollIntoViewIfNeeded();
  await snap('assess-result',{mode:'page',boxes:{result:'.pcos-output',reasons:'.pcos-output .pcos-reason'}});
  // Evidence profile
  await go(page,'analytics');
  await page.locator('.evidence-why').first().evaluate(d=>d.open=true);
  await snap('evidence',{mode:'page',boxes:{card:'.evidence-card',head:'.evidence-head',metrics:'.evidence-metrics',chart:'.evidence-chart',item1:'.evidence-item',why:'.evidence-why',discuss:'.evidence-discuss',next:'.evidence-next-wrap',range:'.analytics-range, [role=group]'}});
  // Cycle
  await go(page,'cycle');
  await snap('cycle',{mode:'page',boxes:{ring:'.cycle-hero, .cycle-summary, .dash-cycle-ring',calendar:'.cal-card',quick:'.cycle-calendar-tools',day:'.live-cycle-editor',history:'.hist-card'}});
  // Reports
  await go(page,'reports');
  await snap('reports',{boxes:{steps:'.report-steps',stats:'.report-counts, .reports-stats',pending:page.getByText('1 report is awaiting your review'),library:page.getByRole('heading',{name:'My report library'}),sample:btn(page,'Open sample report'),open:btn(page,'Open report').first()}});
  await btn(page,'Open report').first().click();await page.waitForTimeout(1500);
  await snap('report-review',{mode:'page',boxes:{steps:'.report-steps',original:'.report-original, .report-preview',row1:'.report-result-row',edit:'.report-result-row details',confirm:'details.report-manual:last-of-type'}});
  const confirm=page.locator('details.report-manual',{hasText:'Confirm results to unlock explanation'});
  await confirm.locator('summary').click();await page.waitForTimeout(400);
  await confirm.scrollIntoViewIfNeeded();
  await snap('report-confirm',{boxes:{confirm:confirm,button:btn(page,'Confirm all & save to timeline')}});
  await btn(page,'Confirm all & save to timeline').click();await page.waitForTimeout(1500);
  await page.evaluate(()=>scrollTo(0,0));
  await btn(page,'Analyze report').click().catch(()=>{});await page.waitForTimeout(1500);
  await snap('report-verified',{mode:'page',boxes:{steps:'.report-steps',results:'.report-result-row',bars:'.range-bar',counts:'.report-counts',explain:'.report-explanation-output',next:btn(page,'See verified health timeline')}});
  await go(page,'timeline');
  await snap('timeline',{mode:'page',boxes:{chart:'svg',table:'table'}});
  // AI Guide (Bangla question, English interface)
  await go(page,'guide');
  await page.getByLabel('Language',{exact:true}).selectOption('bn');
  await snap('guide-0',{boxes:{starters:'.guide-starters',personal:'.guide-personal',box:'textarea',lang:page.getByLabel('Language',{exact:true}),usage:'.guide-workspace .dash-muted'}});
  const question='আমার মাসিক কি নিয়মিত?';const ta=page.locator('textarea');
  for(const [i,n] of [3,7,11,question.length].entries()){await ta.fill(question.slice(0,n));await snap('guide-t'+(i+1),{boxes:{box:'textarea',send:btn(page,'Send')}})}
  await btn(page,'Send').click();await page.waitForTimeout(3600);
  await page.locator('.guide-chat-log').evaluate(n=>n.scrollTop=n.scrollHeight);
  await snap('guide-answer',{boxes:{log:'.guide-chat-log',answer:'.guide-assistant',sources:'.guide-assistant details, .guide-trust, .guide-assistant .guide-sources'}});
  await ta.fill('তলপেটে প্রচণ্ড ব্যথা');await snap('guide-emerg-type',{boxes:{box:'textarea',send:btn(page,'Send')}});
  await btn(page,'Send').click();await page.locator('dialog[open]').waitFor();await page.waitForTimeout(500);
  await snap('guide-urgent',{boxes:{dialog:'dialog[open] > *, dialog[open]',call:'dialog[open] a, dialog[open] .urgent-call'}});
  await page.keyboard.press('Escape');await page.waitForTimeout(300);
  // Care plan
  await go(page,'plan');
  await snap('plan',{mode:'page',boxes:{priorities:'.care-condition-summary',tasks:'.daily-care-section',week:'.weekly-card',adapt:'.weekly-focus-grid',meals:'.daily-plan-grid'}});
  // Doctor finder
  await go(page,'doctors');
  await page.getByLabel('Division',{exact:true}).selectOption('Dhaka');
  await page.getByLabel('District',{exact:true}).selectOption('Dhaka');
  await page.getByLabel('Area / upazila',{exact:true}).selectOption('uttara');
  const concern=page.getByLabel('Health concern',{exact:true});if(await concern.count()){const opts=await concern.locator('option').allTextContents();const o=opts.find(t=>/PCOS/.test(t));if(o)await concern.selectOption({label:o})}
  await page.waitForTimeout(600);
  await snap('doctors',{mode:'page',boxes:{filters:page.getByLabel('Division',{exact:true}),concern:concern,result:'.doctor-result',results:'.doctor-results, .doctor-result'}});
  // Follow-up
  await go(page,'care');
  await page.getByLabel('Title',{exact:true}).fill('Gynecology appointment — bring visit summary');
  await page.getByLabel('Type',{exact:true}).selectOption('appointment');
  const due=page.getByLabel(/Date and time/);await due.fill('2026-12-28T10:30');
  const lead=page.getByLabel('Reminder',{exact:true});if(await lead.count())await lead.selectOption({index:2}).catch(()=>{});
  await btn(page,'Save follow-up').click();await page.waitForTimeout(900);
  await snap('followup',{mode:'page',boxes:{form:'.live-card',schedule:'.live-list',item:'.live-list > *'}});
  // Supplement safety
  await go(page,'supplements');
  await page.getByLabel('Levothyroxine (thyroid medicine)',{exact:true}).check();
  await page.getByLabel('Iron (including ferrous sulfate/fumarate)',{exact:true}).check();
  await btn(page,'Check selected ingredients').click();await page.waitForTimeout(700);
  await snap('supplements',{mode:'page',boxes:{picker:page.getByLabel('Find ingredient',{exact:true}),checks:page.getByLabel('Iron (including ferrous sulfate/fumarate)',{exact:true}),result:'.supp-result',summary:page.locator('.dash-card',{hasText:'Screening results'}),choices:'.supp-choices',check:btn(page,'Check selected ingredients')}});
  // Subscription (Free) and simulated checkout
  await go(page,'subscription');
  await snap('plans',{mode:'page',boxes:{free:'.billing-price-card',plus:'.billing-plus',plans:'.billing-plans',compare:'.billing-comparison'}});
  await btn(page,'Yearly').click();await btn(page,'Upgrade to Plus').click();await page.waitForTimeout(400);
  await btn(page,'bKash').click();await page.waitForTimeout(300);
  await snap('checkout',{boxes:{dialog:'dialog[open], .billing-checkout',pay:btn(page,'Simulate payment')}});
  await btn(page,'Simulate payment').click();await page.getByRole('heading',{name:'Demo payment successful'}).waitFor();
  await snap('checkout-done',{boxes:{dialog:'dialog[open], .billing-checkout'}});
  await btn(page,'View active subscription').click();await page.waitForTimeout(600);
  // Doctor Visit Summary (Plus)
  await go(page,'visit');
  await page.getByRole('checkbox',{name:'Last four recorded period dates and up to three cycle lengths'}).check();
  await page.getByRole('checkbox',{name:'Latest user-confirmed lab values, dates and printed ranges'}).check();
  await page.getByRole('checkbox',{name:/Guideline-based observations/}).check();
  await page.getByRole('checkbox',{name:/I consent to include/}).check();
  await page.getByLabel('Language',{exact:true}).selectOption('both');
  await snap('visit-form',{mode:'page',boxes:{choices:page.getByRole('checkbox',{name:'Last four recorded period dates and up to three cycle lengths'}),consent:page.getByRole('checkbox',{name:/I consent to include/}),lang:page.getByLabel('Language',{exact:true}),generate:btn(page,'Generate visit summary')}});
  await btn(page,'Generate visit summary').click();await page.locator('#visit-print-sheet').waitFor();await page.waitForTimeout(600);
  await page.locator('#visit-print-sheet').scrollIntoViewIfNeeded();
  await snap('visit-sheet',{mode:'page',boxes:{sheet:'#visit-print-sheet',questions:'#visit-print-sheet .visit-questions',evidence:'#visit-print-sheet .visit-evidence, #visit-print-sheet section:nth-of-type(3)',export:'.visit-export-actions'}});
  await context.close();
}

/* ---------------- 3. Mobile ---------------- */
{
  const {context,page,snap}=await demoPage({width:390,height:844},{mobile:true,tour:'done'});
  await page.goto(base+'live.html?demo=1#account');await page.waitForTimeout(1800);
  await renameDemo(page);
  await go(page,'home');await page.evaluate(()=>scrollTo(0,0));
  await snap('m-home',{boxes:{checkin:'.checkin-bar',cycle:'.dash-cycle-card',nav:'.live-shell-nav',help:'.help-launch'}});
  await go(page,'cycle');
  await snap('m-cycle',{boxes:{ring:'.cycle-hero, .dash-cycle-ring',calendar:'.cal-card'}});
  await go(page,'home');await page.evaluate(()=>scrollTo(0,0));
  await btn(page,'Edit today’s check-in').click();await page.locator('dialog[open]').waitFor();await page.waitForTimeout(500);
  const dlg=page.locator('dialog[open]');
  for(const n of ['Light','Cramps','Fatigue']){const b=dlg.getByRole('button',{name:n,exact:true});if(await b.count()&&await b.getAttribute('aria-pressed')!=='true')await b.click().catch(()=>{});await page.waitForTimeout(150)}
  await snap('m-checkin',{boxes:{dialog:'dialog[open]',flow:dlg.getByRole('button',{name:'Light',exact:true}),save:dlg.getByRole('button',{name:'Save check-in'})}});
  await page.keyboard.press('Escape');await page.waitForTimeout(300);
  await go(page,'guide');
  await snap('m-guide',{boxes:{box:'textarea'}});
  await go(page,'help');
  await snap('m-help',{boxes:{search:'.help-search'}});
  await context.close();
  // Bangla mobile
  const bn=await demoPage({width:390,height:844},{mobile:true,tour:null,lang:'bn'});
  await bn.page.goto(base+'live.html?demo=1#account');await bn.page.waitForTimeout(1800);
  await bn.page.getByLabel(/পূর্ণ নাম|Full name/).first().fill(PERSON.name);await bn.page.getByRole('button',{name:/স্বাস্থ্য প্রোফাইল সেভ|Save health profile/}).first().click();await bn.page.waitForTimeout(800);
  await go(bn.page,'home');await bn.page.getByRole('dialog').waitFor();await bn.page.waitForTimeout(500);
  await bn.snap('m-tour-bn',{boxes:{pop:'.tour-pop'}});
  await btn(bn.page,'এখন নয়').click();await bn.page.waitForTimeout(300);
  await bn.page.evaluate(()=>scrollTo(0,0));
  await bn.snap('m-home-bn',{boxes:{checkin:'.checkin-bar'}});
  await go(bn.page,'help');await bn.snap('m-help-bn',{boxes:{search:'.help-search'}});
  await go(bn.page,'guide');
  await bn.page.locator('textarea').fill('তলপেটে প্রচণ্ড ব্যথা');await bn.page.locator('.guide-workspace button',{hasText:/পাঠান|Send/}).last().click();
  await bn.page.locator('dialog[open]').waitFor();await bn.page.waitForTimeout(500);
  await bn.snap('m-urgent-bn',{boxes:{dialog:'dialog[open]'}});
  await bn.context.close();
}
await writeFile(path.join(out,'manifest.json'),JSON.stringify(manifest,null,1));
await browser.close();
console.log('done',Object.keys(manifest).length,'states');
