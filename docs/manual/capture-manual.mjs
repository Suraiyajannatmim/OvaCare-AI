// Captures annotated-figure sources for the user manuals, in English or Bangla UI.
// Usage: node docs/manual/capture-manual.mjs <outDir> <en|bn> [baseUrl]
import {chromium} from 'playwright';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const out=path.resolve(process.argv[2]||'manual-capture'),lang=process.argv[3]||'en';
const base=(process.argv[4]||'http://127.0.0.1:8080/').replace(/\/?$/,'/');
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const DSF=2,PERSON='Ayesha Rahman';
await mkdir(out,{recursive:true});
const src=await readFile(path.join(repo,'live.js'),'utf8');
const bnOf=k=>{const e=k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const m=src.match(new RegExp('["\']'+e+'["\']\\s*:\\s*["\']([^"\']+)'));return m?m[1]:null};
const L=en=>lang==='bn'&&bnOf(en)?bnOf(en):en;
const browser=await chromium.launch();
const manifest={};

function snapper(page){
  return async(name,boxes={},{focus=null}={})=>{
    await page.evaluate(()=>{const s=document.querySelector('#live-status');if(s)s.textContent=''});
    if(focus){const f=typeof focus==='string'?page.locator(focus).first():focus;await f.evaluate(n=>n.scrollIntoView({block:'center'})).catch(()=>{});await page.waitForTimeout(300)}
    const meta={name,lang,viewport:page.viewportSize(),dsf:DSF,boxes:{}};
    for(const [k,sel] of Object.entries(boxes)){
      const loc=typeof sel==='string'?page.locator(sel).first():sel;
      const b=await loc.boundingBox().catch(()=>null);
      if(!b||b.width<2){console.warn('missing',name,k);continue}
      meta.boxes[k]=[b.x*DSF,b.y*DSF,b.width*DSF,b.height*DSF];
    }
    await page.screenshot({path:path.join(out,name+'.png')});
    manifest[name]=meta;console.log('captured',name);
  };
}
async function context(viewport,{tour='done',mobile=false,mock=false}={}){
  const ctx=await browser.newContext({viewport,deviceScaleFactor:DSF,serviceWorkers:'block',isMobile:mobile,hasTouch:mobile,locale:'en-GB',timezoneId:'Asia/Dhaka'});
  await ctx.addInitScript(([t,l])=>{try{if(!sessionStorage.getItem('m')){sessionStorage.setItem('m','1');if(t)localStorage.setItem('ovacare-tour-v1',t);else localStorage.removeItem('ovacare-tour-v1');localStorage.setItem('ovacare-ui-language',l)}}catch{}},[tour,lang]);
  const page=await ctx.newPage();page.on('dialog',d=>d.accept());page.on('pageerror',e=>console.warn('pageerror',e.message));
  if(mock){const smoke=await readFile(path.join(repo,'tests/live-smoke.mjs'),'utf8');const i=smoke.indexOf('const mock=`');const body=smoke.slice(i+12,smoke.indexOf('`;',i));
    await page.route('https://esm.sh/@supabase/supabase-js@2.49.4',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body}))}
  await page.route('**/*',r=>{const u=new URL(r.request().url());return u.hostname==='127.0.0.1'||u.hostname==='esm.sh'&&mock?r.fallback():r.abort()});
  return {ctx,page,snap:snapper(page)};
}
const go=async(page,h)=>{await page.evaluate(x=>{location.hash=x},h);await page.waitForTimeout(1300);await page.evaluate(()=>scrollTo(0,0))};
const click=async(page,en,extra)=>{const names=[en,L(en),extra].filter(Boolean);for(const n of names){const b=page.getByRole('button',{name:n,exact:true});if(await b.count()){await b.first().click();return}}throw Error('button not found: '+names.join(' / '))};
async function rename(page){await go(page,'account');await page.locator('#live-content input[type=text]').first().fill(PERSON);await click(page,'Save health profile');await page.waitForTimeout(700)}

/* Signed-out screens (mocked sign-in service) */
{
  const {ctx,page,snap}=await context({width:1280,height:800},{mock:true});
  await page.goto(base+'live.html');await page.locator('.auth-hero').waitFor();await page.waitForTimeout(500);
  await snap('signin',{hero:'.auth-hero',form:'form.live-card',create:page.getByRole('button',{name:L('Create account'),exact:true}),demo:'.guest-demo-button',howto:'.auth-help-link',lang:'.ui-language-toggle',help:'.help-launch'});
  await click(page,'Create account');await page.waitForTimeout(600);
  const inputs=page.locator('form.live-card input');
  await page.locator('form.live-card input[type=email]').fill('ayesha.rahman@example.com');
  for(const pw of await page.locator('form.live-card input[type=password]').all())await pw.fill('demo-only-1234');
  await snap('signup',{email:'form.live-card input[type=email]',password:'form.live-card input[type=password]',profile:'form.live-card .live-card, form.live-card fieldset, form.live-card details',register:'form.live-card button[type=submit]'},{focus:'form.live-card input[type=email]'});
  await ctx.close();
}
/* Desktop demo */
{
  const {ctx,page,snap}=await context({width:1280,height:800},{tour:null});
  await page.goto(base+'live.html?demo=1#account');await page.waitForTimeout(1800);await rename(page);
  await go(page,'home');await page.locator('.tour-pop').waitFor();await page.waitForTimeout(500);
  await snap('tour',{pop:'.tour-pop',start:'.tour-next',later:'.tour-back'});
  await page.locator('.tour-next').click();await page.waitForTimeout(600);
  await snap('tour2',{pop:'.tour-pop',spot:'.tour-spotlight',next:'.tour-next',skip:'.tour-skip'});
  await page.locator('.tour-skip').click();await page.waitForTimeout(400);await page.evaluate(()=>scrollTo(0,0));
  await snap('home',{checkin:'.checkin-bar',cycle:'.dash-cycle-card',evidence:'.home-priority > :nth-child(2)',next:'.home-next-care',nav:'.live-nav-primary',help:'.help-launch',lang:'.ui-language-toggle',exit:'.guest-demo-exit'});
  await snap('home-tools',{tools:'.home-tool-groups',visit:'.home-visit-action'},{focus:'.home-tool-groups'});
  await snap('home-help',{strip:'.home-help-strip',more:'.home-details'},{focus:'.home-help-strip'});
  await snap('nav',{primary:'.live-nav-primary',extra:'.live-nav-extra'});
  await page.locator('.checkin-bar button').first().click();await page.locator('dialog[open]').waitFor();await page.waitForTimeout(400);
  await snap('checkin',{dialog:'dialog[open] .checkin-sheet, dialog[open] > *',mood:'dialog[open] [role=group]',save:page.locator('dialog[open] button').last()});
  await page.keyboard.press('Escape');await page.waitForTimeout(300);
  await go(page,'cycle');
  await snap('cycle',{overview:'.cycle-overview',calendar:'.cal-card',tools:'.cycle-calendar-tools',editor:'.live-cycle-editor'});
  await snap('cycle-history',{history:'.hist-card',confirm:page.locator('.live-card').filter({hasText:L('Confirm period dates')}).first()},{focus:'.hist-card'});
  await go(page,'analytics');
  await page.locator('.evidence-why').first().evaluate(d=>d.open=true);
  await snap('evidence',{metrics:'.evidence-metrics',chart:'.evidence-chart',item:'.evidence-item',why:'.evidence-why'},{focus:'.evidence-chart'});
  await snap('evidence-next',{discuss:'.evidence-discuss',next:'.evidence-next',missing:'.evidence-missing'},{focus:'.evidence-next'});
  await go(page,'assessment');
  const values=['no','no','adult_3plus','natural','long','yes','yes','no','no'];
  const selects=page.locator('#live-content select');const n=await selects.count();
  let vi=0;for(let i=0;i<n&&vi<values.length;i++){const opts=await selects.nth(i).locator('option').evaluateAll(o=>o.map(x=>x.value));if(opts.includes(values[vi])){await selects.nth(i).selectOption(values[vi]);vi++}}
  await snap('assessment',{emergency:'#live-content .notice, #live-content [role=note], #live-content .pcos-emergency',first:selects.nth(1),review:page.getByRole('button',{name:L('Review my answers')})},{focus:selects.nth(1)});
  await click(page,'Review my answers');await page.locator('.pcos-output').waitFor();
  await snap('assessment-result',{result:'.pcos-output',reasons:'.pcos-output .pcos-reason'},{focus:'.pcos-output'});
  await go(page,'reports');
  await snap('reports',{steps:'.report-steps',sample:page.getByRole('button',{name:L('Open sample report')}),library:page.getByRole('button',{name:L('Open report')}).first(),pending:page.getByRole('button',{name:/Show reports needing review|যাচাই/}).first()});
  await page.getByRole('button',{name:L('Open report')}).first().click();await page.waitForTimeout(1500);await page.evaluate(()=>scrollTo(0,0));
  await snap('report-review',{steps:'.report-steps',row:'.report-result-row',edit:'.report-result-row details',original:'#live-content .card'},{focus:'.report-result-row'});
  const confirm=page.locator('details.report-manual').last();await confirm.locator('summary').click();await page.waitForTimeout(300);
  await snap('report-confirm',{confirm:confirm,button:confirm.locator('button').last()},{focus:confirm});
  await confirm.locator('button').last().click();await page.waitForTimeout(1500);await page.evaluate(()=>scrollTo(0,0));
  await click(page,'Analyze report');await page.waitForTimeout(1200);
  await snap('report-verified',{counts:'.report-counts',row:'.report-result-row',bar:'.range-bar'},{focus:'.report-counts'});
  await snap('report-explain',{explain:'.report-explanation-output'},{focus:'.report-explanation-output'});
  await go(page,'timeline');
  await snap('timeline',{select:'#live-content select',chart:'#live-content svg',table:'#live-content table'},{focus:'#live-content svg'});
  await go(page,'guide');
  await page.locator('#live-content select').first().selectOption('bn');
  await snap('guide',{lang:'#live-content select',shared:'.guide-workspace details',starters:'.guide-starters',box:'textarea',send:page.getByRole('button',{name:L('Send'),exact:true})});
  await page.locator('textarea').fill('আমার মাসিক কি নিয়মিত?');await click(page,'Send');await page.waitForTimeout(3600);
  await page.locator('.guide-chat-log').evaluate(n=>n.scrollTop=n.scrollHeight);
  await snap('guide-answer',{answer:'.guide-assistant',sources:'.guide-assistant details'},{focus:'.guide-chat-log'});
  await page.locator('textarea').fill('তলপেটে প্রচণ্ড ব্যথা');await click(page,'Send');await page.locator('dialog[open]').waitFor();await page.waitForTimeout(500);
  await snap('urgent',{dialog:'dialog[open]',call:'dialog[open] a'});
  await page.keyboard.press('Escape');
  await go(page,'plan');
  await snap('plan',{priorities:'.care-condition-summary',tasks:'.daily-care-section'},{focus:'.daily-care-section'});
  await snap('plan-week',{week:'.weekly-card'},{focus:'.weekly-card'});
  await snap('plan-meals',{meals:'.daily-plan-grid'},{focus:'.daily-plan-grid'});
  await go(page,'doctors');
  const sel=page.locator('#live-content select');
  await sel.nth(0).selectOption('Dhaka');await page.waitForTimeout(200);await sel.nth(1).selectOption('Dhaka');await page.waitForTimeout(200);await sel.nth(2).selectOption('uttara');await page.waitForTimeout(600);
  await snap('doctors',{division:sel.nth(0),district:sel.nth(1),area:sel.nth(2),concern:sel.nth(3)},{focus:sel.nth(1)});
  await snap('doctors-results',{result:'.doctor-result'},{focus:'.doctor-result'});
  await go(page,'care');
  await page.locator('#live-content input[type=text]').first().fill(lang==='bn'?'গাইনি অ্যাপয়েন্টমেন্ট':'Gynecology appointment');
  await page.locator('#live-content input[type=datetime-local]').first().fill('2026-12-28T10:30');
  await click(page,'Save follow-up');await page.waitForTimeout(800);await page.evaluate(()=>scrollTo(0,0));
  await snap('followup',{form:'#live-content .live-card',schedule:'#live-content .live-list'});
  await go(page,'supplements');
  const chips=page.locator('.supp-choices input');await chips.nth(0).check();await chips.nth(9).check();
  await snap('supplements',{search:'#live-content input[type=search]',chips:'.supp-choices',check:'.supp-check'},{focus:'.supp-choices'});
  await page.locator('.supp-check').click();await page.waitForTimeout(900);
  await snap('supplements-result',{result:'.supp-result'},{focus:'.supp-result'});
  await go(page,'subscription');
  await snap('plans',{free:'.billing-price-card',plus:'.billing-plus'},{focus:'.billing-plans'});
  await click(page,'Upgrade to Plus');await page.waitForTimeout(400);
  await snap('checkout',{order:'#live-content .card, dialog[open]'});
  await click(page,'Simulate payment');await page.waitForTimeout(700);
  await go(page,'visit');
  const boxes=page.locator('#live-content input[type=checkbox]');const bc=await boxes.count();
  for(let i=0;i<bc;i++){const lab=await boxes.nth(i).evaluate(n=>(n.closest('label')?.textContent||'').toLowerCase());if(/period|cycle|confirmed|guideline|consent|মাসিক|নিশ্চিত|গাইডলাইন|সম্মতি/.test(lab)&&!/symptom|medication|উপসর্গ|ওষুধ|notes|নোট/.test(lab))await boxes.nth(i).check()}
  await snap('visit',{choices:'#live-content fieldset, #live-content .visit-root .live-card',generate:page.getByRole('button',{name:/Generate visit summary|সারসংক্ষেপ তৈরি/})},{focus:page.getByRole('button',{name:/Generate visit summary|সারসংক্ষেপ তৈরি/})});
  await page.getByRole('button',{name:/Generate visit summary|সারসংক্ষেপ তৈরি/}).click();await page.locator('#visit-print-sheet').waitFor();await page.waitForTimeout(500);
  await snap('visit-sheet',{sheet:'#visit-print-sheet',export:'.visit-export-actions'},{focus:'#visit-print-sheet'});
  await go(page,'help');
  await snap('help',{search:'.help-search',quick:'.help-quick',tour:'.help-tour-button'});
  await snap('help-features',{features:'.help-features'},{focus:'.help-category'});
  await go(page,'account');
  await snap('account',{profile:'#live-content .live-grid > :first-child',help:'.help-account-card'});
  await ctx.close();
}
/* Mobile */
{
  const {ctx,page,snap}=await context({width:390,height:844},{mobile:true});
  await page.goto(base+'live.html?demo=1#account');await page.waitForTimeout(1800);await rename(page);
  await go(page,'home');
  await snap('m-home',{nav:'.live-shell-nav',checkin:'.checkin-bar',help:'.help-launch',lang:'.ui-language-toggle'});
  await page.locator('.live-more-btn').click();await page.waitForTimeout(500);
  await snap('m-more',{panel:'.live-nav-extra',more:'.live-more-btn'});
  await ctx.close();
}
await writeFile(path.join(out,'manifest.json'),JSON.stringify(manifest,null,1));
await browser.close();console.log('done',Object.keys(manifest).length);
