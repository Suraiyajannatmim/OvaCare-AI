import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 for(const [width,height,lang] of [[1280,800,'en'],[390,844,'bn']]){
  const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
  await ctx.addInitScript(l=>{localStorage.setItem('ovacare-tour-v1','done');localStorage.setItem('ovacare-ui-language',l)},lang);
  const questionRequests=[];
  await ctx.route('**/*',r=>{const url=new URL(r.request().url());if(url.hostname!=='127.0.0.1'){questionRequests.push(url.hostname);return r.abort()}return r.continue()});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8080/live.html?demo=1#help');
  const search=page.locator('#help-search');await search.waitFor({timeout:15000});
  const requestsBefore=questionRequests.length;
  const link=page.locator('.help-ml-suggestion [data-tool-route="reports"]');
  for(const text of ['add a scanned lab report and check its values','রিপোর্ট থেকে পড়া মান ঠিক করতে চাই','ultrasound report upload kothay']){
   await search.fill(text);await link.waitFor();assert.ok(await link.isVisible());
  }
  await search.fill('zzzz-no-such-topic');assert.ok(!await page.locator('.help-ml-suggestion').isVisible());assert.ok(await page.locator('.help-empty').isVisible());
  await search.fill('I am bleeding heavily');assert.ok(!await page.locator('.help-ml-suggestion').isVisible());
  assert.ok(await page.locator('.help-safety').isVisible());
  await search.fill('');assert.equal(await page.locator('.help-feature:visible').count(),12);
  await search.fill('ultrasound report upload kothay');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  assert.equal(questionRequests.length,requestsBefore,'search should not generate external requests');
  await link.click();
  await page.waitForFunction(()=>document.body.dataset.section==='reports');
  assert.deepEqual(errors,[]);
  console.log('Tool finder browser passed:',lang,width);
  await ctx.close();
 }
}finally{await browser.close()}
