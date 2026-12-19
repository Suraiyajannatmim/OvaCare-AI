import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 for(const [width,height,lang] of [[1280,800,'en'],[390,844,'bn']]){
  const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
  await ctx.addInitScript(l=>{localStorage.setItem('ovacare-tour-v1','done');localStorage.setItem('ovacare-ui-language',l)},lang);
  await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8080/live.html?demo=1#analytics');
  const panel=page.locator('.reliability-card');await panel.waitFor({timeout:15000});
  const metrics=await panel.locator('.reliability-metrics strong').allTextContents();
  assert.deepEqual(metrics,['6','2','0 / 2','6']);
  await panel.locator('summary').click();
  const content=await panel.innerText();
  assert.match(content,lang==='bn'?/তথ্যের নির্ভরযোগ্যতা/:/Evidence reliability/);
  assert.match(content,lang==='bn'?/নির্ভুলতার কোনো স্কোর দাবি করা হচ্ছে না/:/No accuracy score is claimed/);
  assert.match(content,lang==='bn'?/বর্তমান নিশ্চিত রিপোর্ট/:/Only results linked to a current verified report/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  assert.deepEqual(errors,[]);
  await ctx.close();
 }
 console.log('PASS: evidence reliability analytics on desktop English and mobile Bangla, offline-network demo, data-provenance counts and safe abstention');
}finally{await browser.close()}
