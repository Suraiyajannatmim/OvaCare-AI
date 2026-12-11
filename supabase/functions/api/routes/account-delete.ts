import { admin, corsHeaders, fail, json, readJson, requireUser } from '../lib/http.ts';

// Check only after requireUser verifies this exact access token with Supabase Auth.
// A refreshed access token is not evidence of a fresh password authentication.
function recentPassword(token:string,uid:string):boolean {
 try {
  const encoded=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
  const claims=JSON.parse(atob(encoded+'='.repeat((4-encoded.length%4)%4)));
  const now=Math.floor(Date.now()/1000);
  return claims.sub===uid && Array.isArray(claims.amr) && claims.amr.some((m:any)=>m.method==='password'&&typeof m.timestamp==='number'&&m.timestamp<=now+30&&m.timestamp>=now-300);
 }catch{return false}
}

async function listAll(prefix:string):Promise<string[]> {
 const db=admin(),paths:string[]=[],queue=[prefix];
 let scanned=0;
 while(queue.length){
  const dir=queue.shift()!;
  for(let offset=0;;offset+=100){
   const {data,error}=await db.storage.from('reports').list(dir,{limit:100,offset,sortBy:{column:'name',order:'asc'}});
   if(error||!data)throw Error('storage_listing_failed');
   for(const item of data){
    if(++scanned>10000)throw Error('storage_listing_limit');
    const path=dir+'/'+item.name;
    if(item.id)paths.push(path);else queue.push(path)
   }
   if(data.length<100)break
  }
 }
 return paths
}

export async function handle(req:Request):Promise<Response>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders(req)});
 if(req.method!=='POST')return fail(req,405,'method_not_allowed');
 const auth=await requireUser(req);if(auth instanceof Response)return auth;
 const body=await readJson(req,1000).catch(()=>({}));
 if(body?.confirm!=='DELETE')return fail(req,400,'confirmation_required','Type DELETE to confirm.');
 const uid=auth.user.id;
 if(!recentPassword(auth.token,uid))return fail(req,403,'recent_login_required','Confirm your password again before deleting your account.');
 const db=admin();
 try{
  let files:string[];
  try{files=await listAll(uid)}catch{return fail(req,503,'storage_listing_failed','Could not inventory your documents. Your account has not been deleted. Please retry.')}
  let removed=0;
  for(let i=0;i<files.length;i+=100){
   const batch=files.slice(i,i+100),{error}=await db.storage.from('reports').remove(batch);
   if(error)return fail(req,503,'storage_delete_failed','Some documents may already have been removed. Your account remains; retry deletion to continue.');
   removed+=batch.length
  }
  // Never remove the account after a failed or incomplete storage enumeration.
  try{if((await listAll(uid)).length)return fail(req,409,'files_remaining','Some documents remain. Stop uploads on other devices and retry.')}catch{return fail(req,503,'storage_recheck_failed','Could not confirm document cleanup. Your account remains; retry deletion.')}
  const {error}=await db.auth.admin.deleteUser(uid);
  if(error)return fail(req,503,'account_delete_failed','Documents were removed, but the account could not be deleted. Please retry.');
  // No personal content or user identifiers in operational deletion logs.
  try{await db.from('audit_events').insert({user_id:null,event_type:'account_deleted',detail:{files:removed}})}catch{}
  return json(req,{deleted:true,files_removed:removed})
 }catch{return fail(req,500,'internal_error','Deletion could not be confirmed. Some records may have been removed. Please retry if the account still exists.')}
}
