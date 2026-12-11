import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
const page=await context.newPage();
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const mock=`
const uid='00000000-0000-4000-8000-000000000001';
const user={id:uid,email:'synthetic@example.test'};
let session=null,listener=()=>{};
const rows={profiles:[{id:uid,display_name:'QA'}],user_preferences:[{user_id:uid,language:'en'}],daily_logs:[],cycle_periods:[],care_tasks:[],assessments:[],consents:[],reports:[{id:'r1',user_id:uid,title:'Synthetic CBC',status:'verified',current_version_id:'v1'},{id:'r2',user_id:uid,title:'Unverified example',status:'needs_review',current_version_id:'v2'}],report_versions:[{id:'v2',user_id:uid,mime_type:'application/pdf',storage_path:'qa/test.pdf'}],extracted_values:[{id:'e1',user_id:uid,report_version_id:'v2',test_name:'Hemoglobin',value_text:'11.2',unit:'g/dL',user_status:'pending'}],observations:[{id:'o1',user_id:uid,report_id:'r1',report_version_id:'v1',test_name:'Hemoglobin',test_code:'hb',value_numeric:12,value_text:'12',unit:'g/dL',collection_date:'2026-11-01'},{id:'o2',user_id:uid,report_id:'r1',report_version_id:'v1',test_name:'Hemoglobin',test_code:'hb',value_numeric:13,value_text:'13',unit:'g/dL',collection_date:'2026-12-01'},{id:'o3',user_id:uid,report_id:'r2',report_version_id:'v2',test_name:'Unverified sentinel',value_numeric:999,value_text:'999',unit:'g/dL',collection_date:'2026-12-02'}]};
class Q{constructor(t){this.t=t;this.filters=[];this.mode='select';this.one=false}select(){return this}eq(k,v){this.filters.push(r=>r[k]===v);return this}order(){return this}limit(){return this}single(){this.one=true;return this}maybeSingle(){return this.single()}insert(v){this.mode='insert';this.value=v;return this}upsert(v){this.mode='upsert';this.value=v;return this}update(v){this.mode='update';this.value=v;return this}then(resolve,reject){try{let arr=rows[this.t]??(rows[this.t]=[]);let selected=arr.filter(r=>this.filters.every(f=>f(r)));if(this.mode==='insert'||this.mode==='upsert'){let r={id:crypto.randomUUID(),created_at:new Date().toISOString(),...this.value};arr.push(r);selected=[r]}if(this.mode==='update')selected.forEach(r=>Object.assign(r,this.value));return Promise.resolve({data:this.one?(selected[0]||null):selected,error:null}).then(resolve,reject)}catch(e){return Promise.reject(e).then(resolve,reject)}}}
export function createClient(){return {from:t=>new Q(t),rpc:async()=>({data:'ok',error:null}),storage:{from:()=>({download:async()=>({data:new Blob(['synthetic']),error:null})})},auth:{getSession:async()=>({data:{session},error:null}),onAuthStateChange:fn=>{listener=fn;queueMicrotask(()=>fn('INITIAL_SESSION',session))},signInWithPassword:async()=>{session={user,access_token:'synthetic-token'};listener('SIGNED_IN',session);return {data:{session},error:null}},signUp:async()=>({data:{session:null},error:null}),signOut:async()=>{session=null;listener('SIGNED_OUT',null);return {data:null,error:null}}}}}
`;
await page.route('https://esm.sh/@supabase/supabase-js@2.49.4',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:mock}));
await page.route('**/functions/v1/api/guide',r=>r.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'},body:JSON.stringify({conversation_id:'synthetic',message:{content:'Synthetic education reply'}})}));
const click=async name=>{const target=page.getByRole('button',{name,exact:true});if(['Verified timeline','Follow-up','Health assessment','Account'].includes(name)&&!(await target.isVisible())&&await page.getByRole('button',{name:'More',exact:true}).isVisible())await page.getByRole('button',{name:'More',exact:true}).click();await target.click()};
try{
  await page.goto('http://127.0.0.1:8080/live.html');
  await click('Create account');await page.getByRole('heading',{name:'Create your OvaCare account'}).waitFor();await page.getByLabel('Confirm password',{exact:true}).waitFor();await page.getByLabel('Full name',{exact:true}).waitFor();await page.getByLabel('Date of birth',{exact:true}).waitFor();await page.getByLabel('Gender',{exact:true}).waitFor();await page.getByLabel('Phone number',{exact:true}).waitFor();await page.getByLabel('Height (cm)',{exact:true}).waitFor();await page.getByLabel('Weight (kg)',{exact:true}).waitFor();assert.equal(await page.getByLabel('Email',{exact:true}).inputValue(),'');await click('Back to sign in');await page.getByRole('heading',{name:'Sign in to OvaCare'}).waitFor();await click('Forgot password?');await page.getByRole('heading',{name:'Recover your OvaCare account'}).waitFor();await page.getByRole('button',{name:'Send password reset email'}).waitFor();await click('Back to sign in');
  await page.getByLabel('Email',{exact:true}).fill('synthetic@example.test');await page.getByLabel('Password',{exact:true}).fill('synthetic-only-password');await click('Sign in');
  await page.getByRole('heading',{name:'Complete your health profile'}).waitFor();
  await page.getByLabel('Full name',{exact:true}).fill('QA Tester');
  await page.getByLabel('Date of birth',{exact:true}).fill('2000-01-01');
  await page.getByLabel('Phone number',{exact:true}).fill('+8801000000000');
  await page.getByLabel('Gender',{exact:true}).selectOption('female');
  await page.getByLabel('Height (cm)',{exact:true}).fill('160');
  await page.getByLabel('Weight (kg)',{exact:true}).fill('64');
  await page.getByText('Estimated BMI: 25.0 kg/m²',{exact:false}).waitFor();
  await click('Complete profile & open dashboard');
  await page.getByRole('heading',{name:'Welcome, QA Tester'}).waitFor();
  await page.getByRole('heading',{name:'25.0 kg/m²',exact:true}).waitFor();
  await click('Update height & weight');
  await page.getByLabel('Weight (kg)',{exact:true}).fill('60');
  await click('Save health profile');
  await page.getByText('Health profile saved.',{exact:true}).waitFor();
  await click('Overview');
  await page.getByRole('heading',{name:'23.4 kg/m²',exact:true}).waitFor();
  await page.getByRole('heading',{name:'Your cycle',exact:true}).waitFor();
  await page.getByText('Log the first day of your period to begin tracking.',{exact:true}).waitFor();
  await page.getByRole('heading',{name:'Today’s wellness',exact:true}).waitFor();
  await page.getByRole('heading',{name:'Upcoming care',exact:true}).waitFor();
  await page.getByRole('heading',{name:'My health concerns',exact:true}).waitFor();
  await page.getByText('1 verified',{exact:true}).waitFor();
  await page.getByText('1 need review',{exact:true}).waitFor();
  await click('Good');
  await page.getByText('Today’s mood saved.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Good',exact:true,pressed:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'dashboard mobile viewport overflow');
  assert.equal(await page.locator('#live-tabs').count(),1,'one navigation only');
  await page.screenshot({path:'dashboard-mobile.png',fullPage:true});
  await page.setViewportSize({width:1440,height:900});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'dashboard desktop viewport overflow');
  await page.screenshot({path:'dashboard-desktop.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});

  await click('Cycle & wellness');await page.getByLabel('Mood',{exact:true}).evaluate(el=>{if(el.value!=='good')throw Error('Saved mood not reflected in daily log')});await page.getByLabel('Flow',{exact:true}).selectOption('light');await click('Save daily log');await page.getByText('Daily log saved.',{exact:true}).waitFor();
  await click('Medical reports');await page.getByText('Synthetic CBC',{exact:true}).waitFor();
  const record=page.locator('.live-record').filter({hasText:'Unverified example'});await record.getByRole('button',{name:'Open report'}).click();
  await page.getByRole('heading',{name:'Review original and extracted values'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Explain verified report'}).count(),0);
  await click('Confirm reviewed values');await page.getByText('Review every value and confirm the date before proceeding.',{exact:true}).waitFor();
  await click('Verified timeline');await page.getByRole('img',{name:'Hemoglobin trend in g/dL'}).waitFor();
  assert.equal(await page.getByText('Unverified sentinel',{exact:true}).count(),0);
  await click('AI Guide');await page.getByLabel('Your question').fill('What is hemoglobin?');await click('Send');await page.getByText('Synthetic education reply',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'mobile viewport overflow');
  assert.deepEqual(errors,[],'unexpected browser errors');
  console.log('PASS: registration navigation, initial profile, editable BMI, mobile sign-in, daily log, report verification gate, verified chart, AI Guide request, no horizontal overflow (mocked service)');
}finally{await browser.close()}
