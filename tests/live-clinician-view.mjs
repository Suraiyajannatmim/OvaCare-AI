// The first-run guided tour is covered by tests/live-help.mjs; these suites start as returning users.
// Clinician opens a patient's expiring share link: read-only view, guidance, evidence section, expiry.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {buildEvidenceProfile,summarizeForVisit} from '../core/cycle-intelligence.js';
const starts=['2025-12-01','2026-02-20','2026-06-10','2026-08-01','2026-10-15'].map(d=>({start_date:d}));
const evidence=summarizeForVisit(buildEvidenceProfile({periods:starts,logs:[],observations:[],today:'2026-12-01'}),[['Generic?','?']]);
const summary={to:'2026-12-01',from:'2026-11-02',days:30,language:'en',selected:['cycles','evidence'],periods:starts.slice(-4).map(p=>({start:p.start_date,end:null})),intervals:[111,52,75],symptoms:[],labs:[],medications:[],omitted:{symptoms:0,labs:0,medications:0},questions:evidence.questions,evidence};
const token='ab'.repeat(32),browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'}),page=await context.newPage(),errors=[];
await context.addInitScript(()=>{try{localStorage.setItem('ovacare-tour-v1','done')}catch{}});
page.on('pageerror',e=>errors.push(e.message));
let reads=0;
await context.route('**/*',async route=>{const u=new URL(route.request().url());
 if(u.pathname.endsWith('/functions/v1/api/visit-summary')){if(route.request().method()==='OPTIONS')return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'},body:''});
  const b=route.request().postDataJSON();reads++;assert.equal(b.action,'read');assert.equal(b.token,token);
  return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify({summary,expires_at:new Date(Date.now()+3*3600e3).toISOString()})})}
 return u.hostname==='127.0.0.1'?route.continue():route.abort()});
try{
 await page.goto('http://127.0.0.1:8080/live.html#visit-share='+token);
 await page.getByRole('heading',{name:'Patient-shared visit summary'}).waitFor({timeout:15000});
 assert.equal(reads,1);
 assert.match(await page.locator('.clinician-meta').innerText(),/expires in\s+(2|3) h/);
 const sheet=page.locator('#visit-print-sheet'),text=await sheet.innerText();
 assert.match(text,/Guideline-based observations \(PCOS · PMOS\)/);assert.match(text,/gap of more than 90 days/i);assert.match(text,/Questions for your clinician \(personalised first\)/);
 await page.getByText('How to read this summary').click();assert.match(await page.locator('.clinician-guide').innerText(),/deterministic rules/);
 assert.equal(await page.locator('.app-sidebar').count(),0,'no patient navigation in clinician view');
 const qr=await page.evaluate(async()=>{const m=await import('/vendor/qrcode.min.mjs');const q=m.default(0,'M');q.addData(location.href);q.make();return q.createSvgTag({cellSize:4,margin:2}).startsWith('<svg')});assert.equal(qr,true,'QR module renders in the browser');
 assert.deepEqual(errors,[]);
 console.log('PASS: clinician share view (read-only, guidance, evidence section, expiry countdown, QR renderer).');
}finally{await browser.close()}
