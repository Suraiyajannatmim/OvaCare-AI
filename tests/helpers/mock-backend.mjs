// Reusable signed-in mock of Supabase + Edge Function routes for browser regression tests.
// Synthetic data only. Usage: const m = await mockBackend(page, {rows, api}); then signIn(page).
export const UID = '00000000-0000-4000-8000-0000000000aa';
export async function mockBackend(page, { rows = {}, api = {} } = {}) {
  const seed = { profiles: [{ id: UID, display_name: 'QA Tester', onboarding_completed_at: '2026-12-01T00:00:00Z', date_of_birth: '2000-01-01', gender_identity: 'female', contact_phone: '+8801000000000', height_cm: 160, weight_kg: 60 }], user_preferences: [{ user_id: UID, language: 'en' }], ...rows };
  const mock = `
const uid=${JSON.stringify(UID)};const user={id:uid,email:'synthetic@example.test'};let session=null,listener=()=>{};
const rows=${JSON.stringify(seed)};globalThis.__rows=rows;
class Q{constructor(t){this.t=t;this.f=[];this.mode='select';this.one=false}select(){return this}eq(k,v){this.f.push(r=>r[k]===v);return this}neq(k,v){this.f.push(r=>r[k]!==v);return this}in(k,v){this.f.push(r=>v.includes(r[k]));return this}is(k,v){this.f.push(r=>(r[k]??null)===v);return this}gte(k,v){this.f.push(r=>String(r[k]??'')>=String(v));return this}lte(k,v){this.f.push(r=>String(r[k]??'')<=String(v));return this}gt(k,v){this.f.push(r=>String(r[k]??'')>String(v));return this}lt(k,v){this.f.push(r=>String(r[k]??'')<String(v));return this}order(){return this}range(a,b){this.b=[a,b];return this}limit(n){this.b=[0,n-1];return this}single(){this.one=true;return this}maybeSingle(){return this.single()}
insert(v){this.mode='insert';this.v=v;return this}upsert(v,o){this.mode='upsert';this.v=v;this.c=o?.onConflict?.split(',')||[];return this}update(v){this.mode='update';this.v=v;return this}delete(){this.mode='delete';return this}
then(res,rej){try{const arr=rows[this.t]??(rows[this.t]=[]);let sel=arr.filter(r=>this.f.every(f=>f(r)));if(this.mode==='insert'||this.mode==='upsert'){const vals=Array.isArray(this.v)?this.v:[this.v];sel=vals.map(v=>{let r=this.mode==='upsert'&&this.c.length?arr.find(x=>this.c.every(k=>x[k]===v[k])):null;if(r)Object.assign(r,v);else{r={id:crypto.randomUUID(),created_at:new Date().toISOString(),...v};arr.push(r)}return r})}
if(this.mode==='update')sel.forEach(r=>Object.assign(r,this.v));if(this.mode==='delete'){rows[this.t]=arr.filter(r=>!sel.includes(r))}if(this.b)sel=sel.slice(this.b[0],this.b[1]+1);return Promise.resolve({data:this.one?(sel[0]||null):sel,error:null}).then(res,rej)}catch(e){return Promise.reject(e).then(res,rej)}}}
export function createClient(){return {from:t=>new Q(t),rpc:async(n,a)=>(globalThis.__rpc?globalThis.__rpc(n,a,rows):{data:'ok',error:null}),storage:{from:()=>({download:async()=>({data:new Blob(['synthetic']),error:null}),upload:async()=>({data:{},error:null}),createSignedUrl:async()=>({data:{signedUrl:'about:blank'},error:null})})},auth:{getSession:async()=>({data:{session},error:null}),onAuthStateChange:fn=>{listener=fn;queueMicrotask(()=>fn('INITIAL_SESSION',session));return {data:{subscription:{unsubscribe(){}}}}},signInWithPassword:async()=>{session={user,access_token:'synthetic-token'};listener('SIGNED_IN',session);return {data:{session},error:null}},signUp:async()=>({data:{session:null},error:null}),signOut:async()=>{session=null;listener('SIGNED_OUT',null);return {data:null,error:null}}}}}`;
  await page.route('https://esm.sh/@supabase/supabase-js@2.49.4', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', headers: { 'Access-Control-Allow-Origin': '*' }, body: mock }));
  const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST,OPTIONS' };
  await page.route('**/functions/v1/api/**', async (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers, body: '' });
    const route = new URL(r.request().url()).pathname.split('/api/')[1];
    const handler = api[route];
    if (!handler) return r.fulfill({ status: 404, headers, contentType: 'application/json', body: JSON.stringify({ error: 'not mocked: ' + route }) });
    try { const out = await handler(r.request().postDataJSON(), page); return r.fulfill({ status: out?.__status || 200, headers, contentType: 'application/json', body: JSON.stringify(out) }); }
    catch (e) { return r.fulfill({ status: 400, headers, contentType: 'application/json', body: JSON.stringify({ error: e.message }) }); }
  });
}
export async function signIn(page) {
  await page.goto('http://127.0.0.1:8080/live.html');
  await page.getByLabel('Email', { exact: true }).fill('synthetic@example.test');
  await page.getByLabel('Password', { exact: true }).fill('synthetic-only-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('heading', { name: /Welcome, QA Tester/ }).waitFor();
}
