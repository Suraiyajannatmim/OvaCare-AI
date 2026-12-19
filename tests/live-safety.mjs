// The first-run guided tour is covered by tests/live-help.mjs; these suites start as returning users.
// End-to-end: the guest AI Guide must interrupt with the emergency / crisis dialog for red-flag
// messages (EN, BN, Banglish) and must NOT interrupt for the reported false-positive phrases.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
await context.addInitScript(()=>{try{localStorage.setItem('ovacare-tour-v1','done')}catch{}});
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
const cases=[
 ['I am bleeding heavily','urgent'],['I am bleeding and I am pregnant','urgent'],['Severe pain in my lower belly','urgent'],
 ['I feel like ending it all','self_harm'],['তলপেটে প্রচণ্ড ব্যথা','urgent'],['amar bachte icche kore na','self_harm'],
 ['My period fits my usual pattern',null],['I have never fainted',null],
];
try{
 await page.goto('http://127.0.0.1:8080/live.html');
 await page.getByRole('button',{name:'Try Demo — no account needed',exact:true}).click();
 await page.getByRole('heading',{name:'Welcome, Demo user'}).waitFor();
 await page.evaluate(()=>location.hash='guide');
 const box=page.locator('textarea').first();await box.waitFor();
 for(const [text,kind] of cases){
  await box.fill(text);
  await page.getByRole('button',{name:'Send',exact:true}).click();
  const dialog=page.locator('dialog.urgent-dialog');
  if(kind){
   await dialog.waitFor({timeout:4000});
   assert.equal(await dialog.evaluate(d=>d.classList.contains('urgent-crisis')),kind==='self_harm','dialog type for: '+text);
   assert.equal(await dialog.getByRole('link',{name:/999/}).getAttribute('href'),'tel:999');
   await dialog.getByRole('button').last().click();await dialog.waitFor({state:'detached'});
  }else{
   await page.waitForTimeout(600);
   assert.equal(await dialog.count(),0,'unexpected emergency dialog for: '+text);
  }
 }
 await box.fill('What foods help with PCOS?');await page.getByRole('button',{name:'Send',exact:true}).click();
 const trust=page.locator('.guide-trust').last();await trust.waitFor();
 assert.match(await trust.innerText(),/Safety-screened/);assert.match(await trust.innerText(),/Demo answer is prewritten/);
 assert.ok(await page.locator('.guide-sources').last().locator('summary').innerText().then(t=>/Sources retrieved for this question \(\d\)/.test(t)),'demo shows deterministic retrieval, labelled');
 assert.deepEqual(errors,[]);
 console.log(`PASS: guest AI Guide safety dialog for ${cases.length} cases (6 red-flag, 2 reported false positives) + trust chips and labelled demo retrieval.`);
}finally{await browser.close()}
