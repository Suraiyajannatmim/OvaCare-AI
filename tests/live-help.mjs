// Guided tour and Help Center: first-run behaviour, persistence, restart, search,
// English and Bangla, desktop and mobile, signed-out access and published help assets.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:8080/';
const browser=await chromium.launch({headless:true});
const errors=[],external=[];
async function newPage(viewport,lang){
 const context=await browser.newContext({viewport,serviceWorkers:'block'});
 if(lang)await context.addInitScript(l=>{try{if(!sessionStorage.getItem('qa-lang-set')){localStorage.setItem('ovacare-ui-language',l);sessionStorage.setItem('qa-lang-set','1')}}catch{}},lang);
 await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname==='127.0.0.1')return route.continue();external.push(u.hostname);return route.abort()});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));return {context,page};
}
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
const stored=page=>page.evaluate(()=>localStorage.getItem('ovacare-tour-v1'));
try{
 /* ---------- Desktop, English ---------- */
 {
  const {context,page}=await newPage({width:1280,height:800});
  await page.goto(base+'live.html?demo=1#home');
  const tour=page.getByRole('dialog',{name:'Welcome to OvaCare'});
  await tour.waitFor();
  assert.equal(await stored(page),null,'tour must not be marked before the user acts');
  await page.getByText('Step 1 of 7').waitFor();
  // Focus is moved into the dialog and Tab stays inside it.
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'tour-title');
  for(let i=0;i<5;i++){await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>!!document.activeElement.closest('.tour-pop')),'focus escaped the tour')}
  await page.getByRole('button',{name:'Start the tour'}).click();
  await page.getByRole('heading',{name:'Start here every day'}).waitFor();
  assert.ok(await page.locator('.tour-spotlight').isVisible(),'spotlight highlights the check-in');
  const spot=await page.locator('.tour-spotlight').boundingBox(),target=await page.locator('.checkin-bar').boundingBox();
  assert.ok(Math.abs(spot.y-(target.y-6))<3&&Math.abs(spot.width-(target.width+12))<3,'spotlight aligns with its target');
  await page.getByRole('button',{name:'Back'}).click();
  await page.getByRole('heading',{name:'Welcome to OvaCare'}).waitFor();
  await page.getByRole('button',{name:'Start the tour'}).click();
  const titles=['Start here every day','Your health at a glance','Four everyday areas','Everything else, grouped','বাংলা or English','Help is always here'];
  for(const [i,t] of titles.entries()){await page.getByRole('heading',{name:t}).waitFor();if(i<titles.length-1)await page.getByRole('button',{name:'Next'}).click()}
  assert.equal(await page.getByRole('button',{name:'Skip tour'}).count(),0,'skip is hidden on the final step');
  await page.getByRole('button',{name:'Finish'}).click();
  await page.locator('.tour-layer').waitFor({state:'detached'});
  assert.equal(await stored(page),'done');
  assert.equal(await page.evaluate(()=>document.body.classList.contains('tour-active')),false);
  // Completion persists: a reload does not interrupt again.
  await page.reload();await page.getByRole('heading',{name:'Welcome, Demo user'}).waitFor();await page.waitForTimeout(1200);
  assert.equal(await page.locator('.tour-layer').count(),0,'completed tour reappeared');
  // Home: categorized tools and help strip.
  await page.locator('.home-details summary').click();
  for(const g of ['Track every day','Understand your health','Get care and stay well'])await page.getByRole('heading',{name:g,exact:true}).waitFor();
  assert.equal(await page.locator('.home-tool-list .dash-action').count(),9);
  await page.locator('.home-help-strip').getByRole('button',{name:'Help & user guide'}).click();
  // Help Center
  await page.getByRole('heading',{name:'Help & user guide',level:2}).waitFor();
  assert.equal(await page.locator('#live-page-title').textContent(),'Help & guide');
  assert.equal(await page.locator('.help-feature').count(),12,'all 12 features documented');
  assert.equal(await page.locator('.help-category').count(),4);
  assert.equal(await page.locator('.help-faq .help-item').count(),8);
  assert.equal(await page.locator('.help-trouble .help-item').count(),8);
  assert.equal(await page.locator('.help-video video source').getAttribute('src'),'help/ovacare-walkthrough.mp4');
  assert.equal(await page.locator('.help-video track').getAttribute('src'),'help/ovacare-walkthrough.en.vtt');
  assert.equal(await page.getByRole('link',{name:'English PDF'}).getAttribute('href'),'help/OvaCare-User-Manual-EN.pdf');
  assert.equal(await page.getByRole('link',{name:'বাংলা PDF'}).getAttribute('href'),'help/OvaCare-User-Manual-BN.pdf');
  assert.match(await page.locator('.help-safety').innerText(),/999/);
  // Search
  const search=page.getByRole('searchbox',{name:'Search help'});
  await search.fill('upload report');
  await page.getByText(/^\d+ results?$/).waitFor();
  assert.ok(await page.locator('.help-feature[data-feature="reports"]').isVisible(),'report scanner found');
  assert.equal(await page.locator('.help-feature[data-feature="doctors"]').isVisible(),false,'unrelated feature hidden');
  assert.equal(await page.locator('.help-quick').isVisible(),false,'quick-start hidden while searching');
  await search.fill('zzzz-no-such-topic');
  await page.getByText(/No matching help topics/).waitFor();
  await search.fill('');
  assert.ok(await page.locator('.help-quick').isVisible());
  assert.equal(await page.locator('.help-feature:visible').count(),12);
  // Feature topic opens the feature.
  await page.locator('.help-feature[data-feature="doctors"] summary').click();
  await page.getByRole('button',{name:'Open Doctor Finder'}).click();
  await page.getByRole('heading',{name:'Doctor finder',exact:true,level:2}).waitFor();
  // Sidebar entry and account entry
  await page.getByRole('button',{name:'Help & guide',exact:true}).click();
  await page.getByRole('heading',{name:'Help & user guide',level:2}).waitFor();
  await page.getByRole('button',{name:'Account',exact:true}).click();
  await page.getByRole('heading',{name:'Help & user guide'}).waitFor();
  await page.getByRole('button',{name:'Open Help Center'}).click();
  await page.getByRole('heading',{name:'Help & user guide',level:2}).waitFor();
  // Restart from Help: opens Home with the tour, Escape skips.
  await page.getByRole('button',{name:'Start tour'}).click();
  await page.getByRole('dialog',{name:'Welcome to OvaCare'}).waitFor();
  assert.equal(await page.locator('#live-page-title').textContent(),'Overview');
  await page.keyboard.press('Escape');
  await page.locator('.tour-layer').waitFor({state:'detached'});
  assert.equal(await stored(page),'skipped');
  // Restart from Account
  await page.getByRole('button',{name:'Account',exact:true}).click();
  await page.getByRole('button',{name:'Restart guided tour'}).click();
  await page.getByRole('dialog',{name:'Welcome to OvaCare'}).waitFor();
  await page.getByRole('button',{name:'Not now'}).click();
  await page.locator('.tour-layer').waitFor({state:'detached'});
  // Topbar launcher
  await page.getByRole('button',{name:'Help & user guide',exact:true}).first().click();
  await page.getByRole('heading',{name:'Help & user guide',level:2}).waitFor();
  assert.equal(await overflow(page),false,'desktop help overflow');
  // Desktop sidebar reaches the Account group, including Help.
  const helpNav=page.locator('.live-nav-item[data-nav-id="help"]');
  await helpNav.scrollIntoViewIfNeeded();assert.ok(await helpNav.isVisible());
  await context.close();
 }
 /* ---------- Mobile, Bangla ---------- */
 {
  const {context,page}=await newPage({width:390,height:844},'bn');
  await page.goto(base+'live.html?demo=1#home');
  await page.getByRole('dialog',{name:'OvaCare-এ স্বাগতম'}).waitFor();
  await page.getByText('ধাপ ১ / ৭').waitFor();
  await page.getByRole('button',{name:'ট্যুর শুরু করুন'}).click();
  await page.getByRole('heading',{name:'প্রতিদিন এখান থেকে শুরু'}).waitFor();
  const pop=await page.locator('.tour-pop').boundingBox();
  assert.ok(pop.x>=0&&pop.x+pop.width<=390,'tour card fits the mobile screen');
  await page.getByRole('button',{name:'পরের ধাপ'}).click();
  await page.getByRole('button',{name:'ট্যুর বাদ দিন'}).click();
  await page.locator('.tour-layer').waitFor({state:'detached'});
  assert.equal(await stored(page),'skipped');
  assert.equal(await overflow(page),false,'mobile home overflow');
  await page.getByRole('button',{name:'সহায়তা ও ব্যবহার নির্দেশিকা'}).first().click();
  await page.getByRole('heading',{name:'সহায়তা ও ব্যবহার নির্দেশিকা',level:2}).waitFor();
  assert.equal(await page.locator('.help-feature').count(),12);
  await page.getByText('OvaCare-এর ১২টি ফিচার').waitFor();
  await page.getByRole('searchbox',{name:'সহায়তা খুঁজুন'}).fill('রিপোর্ট');
  await page.getByText(/^\d+টি ফল$/).waitFor();
  assert.ok(await page.locator('.help-feature[data-feature="reports"]').isVisible());
  assert.equal(await overflow(page),false,'mobile help overflow');
  // Help is in the grouped "More" panel on mobile.
  await page.getByRole('button',{name:'আরও',exact:true}).click();
  await page.locator('.live-nav-item[data-nav-id="help"]').waitFor({state:'visible'});
  await page.screenshot({path:'help-mobile.png'});
  await context.close();
 }
 /* ---------- Signed out: help without an account ---------- */
 {
  const {context,page}=await newPage({width:1280,height:800});
  await page.goto(base+'live.html');
  await page.getByRole('heading',{name:'Connection unavailable'}).waitFor();
  await page.getByRole('button',{name:'Help & user guide'}).click();
  const dialog=page.getByRole('dialog',{name:'Help & user guide'});
  await dialog.waitFor();
  assert.equal(await dialog.locator('.help-feature').count(),12);
  assert.equal(await dialog.getByRole('button',{name:'Start tour'}).count(),0,'tour needs the app shell');
  assert.equal(await dialog.getByRole('button',{name:/^Open /}).count(),0,'no feature shortcuts when signed out');
  await dialog.getByRole('button',{name:'Close help'}).click();
  await dialog.waitFor({state:'detached'});
  assert.equal(await page.locator('.tour-layer').count(),0,'tour never starts on the sign-in screen');
  await context.close();
 }
 /* ---------- Published help assets ---------- */
 {
  const {context,page}=await newPage({width:800,height:600});
  for(const [file,type] of [['help/ovacare-walkthrough.mp4','video/mp4'],['help/ovacare-walkthrough.en.vtt','text/vtt'],['help/ovacare-walkthrough-poster.jpg','image/jpeg'],['help/OvaCare-User-Manual-EN.pdf','application/pdf'],['help/OvaCare-User-Manual-BN.pdf','application/pdf']]){
   const r=await page.request.get(base+file);
   assert.equal(r.status(),200,file+' missing');
   const body=await r.body();
   assert.ok(body.length>1000,file+' is empty');
   if(type==='application/pdf')assert.equal(body.subarray(0,5).toString(),'%PDF-',file);
   if(type==='video/mp4')assert.equal(body.subarray(4,8).toString(),'ftyp',file);
   if(type==='text/vtt')assert.match(body.toString('utf8',0,20),/^WEBVTT/,file);
  }
  await context.close();
 }
 assert.deepEqual(errors,[],'page errors: '+errors.join(' | '));
 assert.deepEqual([...new Set(external)].filter(h=>h!=='esm.sh'),[],'unexpected external requests');
 console.log('PASS: first-run tour (focus trap, spotlight, back/next/finish/skip/Escape, persistence, restart from Help and Account), Help Center (12 features, search, FAQ, troubleshooting, safety, video and manuals), Bangla mobile tour and help, signed-out help dialog, published help assets.');
}finally{await browser.close()}
