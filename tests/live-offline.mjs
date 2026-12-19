import assert from 'node:assert/strict';
// The first-run guided tour is covered by tests/live-help.mjs; these suites start as returning users.
import {chromium} from 'playwright';

const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?
 {executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}: {})});
try{
 const context=await browser.newContext({viewport:{width:390,height:844}});
await context.addInitScript(()=>{try{localStorage.setItem('ovacare-tour-v1','done')}catch{}});
 await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 const page=await context.newPage();
 const root=process.env.OVACARE_TEST_ORIGIN||'http://127.0.0.1:8080';
 await page.goto(root+'/live.html?demo=1');
 await page.getByRole('heading',{name:'Welcome, Demo user'}).waitFor();
 await page.evaluate(async()=>{
   await navigator.serviceWorker.register('./live-sw.js');
   return Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('PWA install timeout')),10000))]);
 });
 await context.setOffline(true);
 await page.reload();
 await page.getByRole('heading',{name:'Welcome, Demo user'}).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 console.log('PASS: installed service worker boots the fictional guest demo offline.');
}finally{await browser.close()}
