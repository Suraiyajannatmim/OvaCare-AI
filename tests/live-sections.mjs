// Sweep: every section of the guest demo opens without errors, failed loads or horizontal
// overflow, on desktop and mobile, in English and Bangla; every navigation entry works.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const sections=['home','cycle','reports','timeline','analytics','supplements','subscription','guide','consult','doctors','visit','care','plan','assessment','account','help'];
const browser=await chromium.launch({headless:true});
const problems=[];let checks=0;
try{
 for(const [label,viewport] of [['desktop',{width:1280,height:800}],['mobile',{width:390,height:844}]]){
  for(const lang of ['en','bn']){
   const context=await browser.newContext({viewport,serviceWorkers:'block'});
   await context.addInitScript(l=>{try{if(!sessionStorage.getItem('qa')){sessionStorage.setItem('qa','1');localStorage.setItem('ovacare-tour-v1','done');localStorage.setItem('ovacare-ui-language',l)}}catch{}},lang);
   await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await page.goto('http://127.0.0.1:8080/live.html?demo=1#home');
   await page.locator('.dash-root').waitFor();
   for(const id of sections){
    await page.evaluate(h=>{location.hash=h},id);
    await page.waitForFunction(h=>document.body.dataset.section===h&&!document.querySelector('#live-content .live-skeleton'),id,{timeout:10000});
    await page.waitForTimeout(150);
    const state=await page.evaluate(()=>({text:document.querySelector('#live-content').innerText.length,failed:/Unable to load|লোড করা যায়নি/.test(document.querySelector('#live-content').innerText.slice(0,200)),overflow:document.documentElement.scrollWidth>innerWidth+1,title:document.querySelector('#live-page-title')?.textContent||''}));
    checks++;
    const where=`${label}/${lang}/${id}`;
    if(state.text<80)problems.push(where+': empty section');
    if(state.failed)problems.push(where+': failed to load');
    if(state.overflow)problems.push(where+': horizontal overflow');
    if(!state.title.trim())problems.push(where+': missing page title');
   }
   // Every navigation entry opens its section.
   if(label==='mobile')await page.locator('.live-more-btn').click();
   const ids=await page.locator('.live-nav-item[data-nav-id]').evaluateAll(n=>n.map(x=>x.dataset.navId));
   assert.equal(new Set(ids).size,sections.length,label+' navigation lists every section');
   for(const id of ids){
    if(label==='mobile'&&!await page.locator(`.live-nav-item[data-nav-id="${id}"]`).isVisible())await page.locator('.live-more-btn').click();
    await page.locator(`.live-nav-item[data-nav-id="${id}"]`).click();
    await page.waitForFunction(h=>document.body.dataset.section===h,id,{timeout:10000});
    checks++;
   }
   if(errors.length)problems.push(`${label}/${lang}: page errors: ${errors.join(' | ')}`);
   await context.close();
  }
 }
 assert.deepEqual(problems,[],problems.join('\n'));
 console.log(`PASS: ${checks} section and navigation checks across desktop/mobile and English/Bangla (no errors, failed loads or overflow).`);
}finally{await browser.close()}
