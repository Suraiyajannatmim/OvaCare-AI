import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {mockBackend,signIn,UID} from './helpers/mock-backend.mjs';
// Report upload pre-checks: on-device photo quality, camera capture control, duplicate file detection,
// and that the guest demo offers no personal upload.
const fx=n=>new URL('./fixtures/'+n,import.meta.url).pathname;
const sharpHash=createHash('sha256').update(readFileSync(fx('synthetic-lab-sharp.jpg'))).digest('hex');
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await context.addInitScript(()=>{try{localStorage.setItem('ovacare-tour-v1','done')}catch{}});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await mockBackend(page,{rows:{reports:[{id:'r-old',user_id:UID,title:'Synthetic lab · last week',status:'verified',category:'cbc',current_version_id:'v-old',created_at:'2026-12-12T08:00:00Z'}],report_versions:[{id:'v-old',user_id:UID,report_id:'r-old',sha256:sharpHash,mime_type:'image/jpeg',storage_path:'x',created_at:'2026-12-12T08:00:00Z'}],verifications:[],observations:[],extracted_values:[]},api:{billing:()=>({plan:'free',subscription:{plan:'free',status:'active'},pricing:{monthly:199,yearly:1999},demo_enabled:true,usage:{chat_used:0,chat_limit:8},history:[]})}});
 await signIn(page);
 await page.evaluate(()=>location.hash='reports');
 await page.getByRole('heading',{name:'Scan a new report'}).waitFor();
 assert.equal(await page.getByLabel('Take a photo of your report').getAttribute('capture'),'environment');
 await page.getByLabel('Document',{exact:true}).setInputFiles(fx('synthetic-lab-sharp.jpg'));
 await page.getByText('Photo check passed').waitFor();
 await page.getByText('You have uploaded this exact file before').waitFor();
 await page.getByText('“Synthetic lab · last week”',{exact:false}).waitFor();
 await page.getByLabel('Document',{exact:true}).setInputFiles(fx('synthetic-lab-blurry.jpg'));
 await page.getByText('This photo may be hard to read').waitFor();
 await page.getByText(/may be blurry/).waitFor();
 assert.equal(await page.getByText('You have uploaded this exact file before').count(),0);
 await page.getByLabel('Document',{exact:true}).setInputFiles(fx('synthetic-lab-dark.jpg'));
 await page.getByText(/looks dark/).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'overflow');
 await page.screenshot({path:'report-prechecks-mobile.png',fullPage:true});
 assert.deepEqual(errors,[]);
 // Guest demo: no personal files stored, no junk record created.
 const gc=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await gc.addInitScript(()=>{try{localStorage.setItem('ovacare-tour-v1','done')}catch{}});const g=await gc.newPage();await g.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await g.goto('http://127.0.0.1:8080/live.html');await g.getByRole('button',{name:'Try Demo — no account needed',exact:true}).click();await g.getByRole('heading',{name:/Welcome/}).waitFor();
 await g.evaluate(()=>location.hash='reports');await g.getByRole('heading',{name:'Try a sample report'}).waitFor();
 assert.equal(await g.getByLabel('Document',{exact:true}).count(),0,'guest demo must not offer personal uploads');
 console.log('PASS: report pre-checks — sharp photo passes, blurry and dark photos warned, camera capture input, duplicate file detected, guest demo offers sample report only.');
}finally{await browser.close()}
