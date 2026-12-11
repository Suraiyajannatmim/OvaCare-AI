import webpush from 'npm:web-push@3.6.7';
import { admin, fail, json, quota, readJson, requireUser, userPlan } from '../lib/http.ts';
function validEndpoint(endpoint:string){
 try{const u=new URL(endpoint);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&endpoint.length<=1000&&(
 u.hostname==='fcm.googleapis.com'||u.hostname==='updates.push.services.mozilla.com'||u.hostname==='push.services.mozilla.com'||u.hostname==='web.push.apple.com'||u.hostname.endsWith('.push.apple.com')||u.hostname==='wns.windows.com'||u.hostname.endsWith('.notify.windows.com')||u.hostname.endsWith('.wns.windows.com'))}catch{return false}
}
async function config(){
 const db=admin();const {data,error}=await db.from('push_worker_config').select('public_key,private_key').eq('id',1).single();if(error)throw Error('Push configuration unavailable');
 if(data.public_key&&data.private_key)return data;
 const k=webpush.generateVAPIDKeys();
 await db.from('push_worker_config').update({public_key:k.publicKey,private_key:k.privateKey}).eq('id',1).is('public_key',null);
 const {data:next,error:e}=await db.from('push_worker_config').select('public_key,private_key').eq('id',1).single();if(e||!next.public_key||!next.private_key)throw Error('Push key initialization failed');return next
}
async function send(sub:any,payload:any){
 if(!validEndpoint(sub.endpoint))return 'invalid';
 const k=await config();
 try{
 const details=webpush.generateRequestDetails({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth}},JSON.stringify(payload),{vapidDetails:{subject:'https://ovacare-ai-bd.vercel.app',publicKey:k.public_key,privateKey:k.private_key},TTL:300,urgency:'normal'});
 const res=await fetch(details.endpoint,{method:details.method,headers:details.headers,body:details.body,redirect:'error',signal:AbortSignal.timeout(8000)});
 await res.body?.cancel();return res.ok?'accepted':res.status===404||res.status===410?'expired':'rejected';
 }catch{return 'failed'}
}
export async function handle(req:Request){
 if(req.method!=='POST')return fail(req,405,'method_not_allowed');
 const auth=await requireUser(req);if(auth instanceof Response)return auth;const uid=auth.user.id,db=admin();
 try{
 const b=await readJson(req,4000);
 if(b.action==='key'){const k=await config();return json(req,{public_key:k.public_key})}
 const endpoint=String(b.endpoint||'');
 if(!validEndpoint(endpoint))return fail(req,400,'unsupported_push_endpoint','This browser push service is not supported.');
 if(b.action==='disable'){const {error}=await db.from('push_subscriptions').delete().eq('user_id',uid).eq('endpoint',endpoint);if(error)return fail(req,500,'disable_failed');return json(req,{disabled:true})}
 if(b.action==='subscribe'){
  const p256dh=String(b.keys?.p256dh||''),secret=String(b.keys?.auth||'');
  if(!/^[A-Za-z0-9_-]{87}$/.test(p256dh)||!/^[A-Za-z0-9_-]{22}$/.test(secret))return fail(req,400,'invalid_subscription');
  const {data:old}=await db.from('push_subscriptions').select('id,user_id,p256dh,auth').eq('endpoint',endpoint).maybeSingle();
  if(old&&(old.p256dh!==p256dh||old.auth!==secret))return fail(req,409,'subscription_conflict','Reset this device subscription and try again.');
  const {count}=await db.from('push_subscriptions').select('id',{count:'exact',head:true}).eq('user_id',uid);
  if((count||0)>=5&&old?.user_id!==uid)return fail(req,429,'device_limit','Up to five notification devices are supported.');
  const {error}=await db.from('push_subscriptions').upsert({user_id:uid,endpoint,p256dh,auth:secret,user_agent:String(b.user_agent||'').slice(0,300)},{onConflict:'endpoint'});
  if(error)return fail(req,500,'subscription_save_failed');
  const {error:pref}=await db.from('user_preferences').update({notify_browser:true,notify_daily_tasks:b.daily===true}).eq('user_id',uid);
  if(pref)return fail(req,500,'preference_save_failed');
  return json(req,{subscribed:true});
 }
 const {data:sub}=await db.from('push_subscriptions').select('id,endpoint,p256dh,auth').eq('user_id',uid).eq('endpoint',endpoint).maybeSingle();
 if(!sub)return fail(req,404,'subscription_missing','Enable notifications on this device first.');
 if(b.action==='status')return json(req,{subscribed:true});
 if(b.action==='test'){
  if(!(await quota(uid,'push_test',await userPlan(uid))))return fail(req,429,'test_limit','Test reminder limit reached.');
  const result=await send(sub,{title:'OvaCare AI',body:'Your test notification is ready.',tag:'ovacare-test',route:'account'});
  if(result==='expired')await db.from('push_subscriptions').delete().eq('id',sub.id).eq('user_id',uid);
  return json(req,{accepted:result==='accepted',result});
 }
 return fail(req,400,'invalid_action');
 }catch{return fail(req,500,'push_unavailable','Notification setup could not be completed.')}
}
export async function dispatch(req:Request){
 if(req.method!=='POST')return fail(req,405,'method_not_allowed');
 const db=admin();const token=req.headers.get('x-reminder-worker')||'';
 if(token.length!==72)return fail(req,401,'not_authenticated');
 const {data:cfg}=await db.from('push_worker_config').select('id').eq('id',1).eq('cron_token',token).maybeSingle();
 if(!cfg)return fail(req,401,'not_authenticated');
 try{
 const {data:rows,error}=await db.rpc('claim_due_push_reminders');if(error)return fail(req,500,'claim_failed');
 let accepted=0,failed=0;
 for(const n of rows||[]){
 const {data:p}=await db.from('user_preferences').select('notify_browser,notify_daily_tasks').eq('user_id',n.user_id).maybeSingle();
 const {data:subs}=await db.from('push_subscriptions').select('id,endpoint,p256dh,auth').eq('user_id',n.user_id).limit(5);
 let eligible=!!p?.notify_browser;
 if(n.dedupe_key.startsWith('daily:')&&!p?.notify_daily_tasks)eligible=false;
 if(n.care_task_id){const {data:t}=await db.from('care_tasks').select('status,due_at,remind_before_minutes').eq('id',n.care_task_id).eq('user_id',n.user_id).maybeSingle();eligible=eligible&&t?.status==='planned'&&new Date(t.due_at).getTime()-t.remind_before_minutes*60000===new Date(n.scheduled_for).getTime()}
 if(n.dedupe_key.startsWith('med:')){
 const date=n.dedupe_key.slice(4,14),time=n.dedupe_key.slice(15);
 const {data:m}=await db.from('medication_reminders').select('id,starts_on,ends_on').eq('user_id',n.user_id).is('archived_at',null).eq('reminder_time',time);
 const {data:checks}=await db.from('medication_checkins').select('reminder_id,status').eq('user_id',n.user_id).eq('log_date',date);
 eligible=eligible&&(m||[]).some(r=>r.starts_on<=date&&(!r.ends_on||r.ends_on>=date)&&!(checks||[]).some(c=>c.reminder_id===r.id&&['taken','skipped'].includes(c.status)));
 }
 const results=eligible?await Promise.all((subs||[]).map(async sub=>{const result=await send(sub,{title:n.title,body:n.body,tag:'ovacare-'+n.id,route:n.care_task_id?'care':'plan'});if(result==='expired'||result==='invalid')await db.from('push_subscriptions').delete().eq('id',sub.id).eq('user_id',n.user_id);return result})): [];
 const ok=results.includes('accepted');if(ok)accepted++;else failed++;
 await db.from('notifications').update({status:!eligible?'cancelled':ok?'sent':'failed',sent_at:ok?new Date().toISOString():null,error:ok||!eligible?null:'Push service did not accept reminder'}).eq('id',n.id);
 }
 return json(req,{claimed:(rows||[]).length,accepted,failed});
 }catch{return fail(req,500,'dispatch_failed')}
}