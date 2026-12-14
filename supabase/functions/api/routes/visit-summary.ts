import {admin,billingState,fail,json,readJson,requireUser} from '../lib/http.ts';
import {buildEvidenceProfile,summarizeForVisit} from '../core/cycle-intelligence.js';
const keys=['cycles','symptoms','labs','medications','evidence'];
const digest=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const clean=(v:any,max=120)=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max);
async function collect(uid:string,b:any){
 const db=admin(),days=b.days===90?90:30,language=['en','bn','both'].includes(b.language)?b.language:'en';
 const selected=keys.filter(k=>b.include?.[k]===true);
 if(!selected.length||b.consent!==true)throw Error('selection_required');
 const to=new Date(Date.now()+21600000).toISOString().slice(0,10),from=new Date(Date.parse(to)-(days-1)*86400000).toISOString().slice(0,10);
 const out:any={to,from,days,language,selected,periods:[],intervals:[],symptoms:[],labs:[],medications:[],omitted:{symptoms:0,labs:0,medications:0},questions:[
 ['What might explain my recorded symptoms and cycle pattern?','আমার উপসর্গ ও মাসিকের ধরন কী কারণে হতে পারে?'],
 ['Which findings or test results need further evaluation?','কোন উপসর্গ বা পরীক্ষার ফল আরও মূল্যায়ন করা দরকার?'],
 ['Should any existing medicines or supplements be reviewed?','বর্তমান ওষুধ বা সাপ্লিমেন্ট নিয়ে কি পর্যালোচনা দরকার?'],
 ['What changes or warning signs should I watch for?','কোন পরিবর্তন বা সতর্কতার লক্ষণ খেয়াল করব?'],
 ['When should I return for follow-up?','কখন আবার ফলো-আপে আসব?']
 ]};
 if(selected.includes('cycles')){
  const {data,error}=await db.from('cycle_periods').select('start_date,end_date').eq('user_id',uid).eq('is_demo',false).lte('start_date',to).order('start_date',{ascending:false}).limit(12);if(error)throw Error('records_unavailable');
  const periods=[...new Map((data||[]).map(r=>[r.start_date,r])).values()].slice(0,4).reverse();
  out.periods=periods.map(r=>({start:r.start_date,end:r.end_date&&r.end_date<=to?r.end_date:null}));
  out.intervals=periods.slice(1).map((r,i)=>Math.round((Date.parse(r.start_date)-Date.parse(periods[i].start_date))/86400000));
 }
 if(selected.includes('symptoms')){
  const {data,error}=await db.from('daily_logs').select('log_date,symptoms').eq('user_id',uid).eq('is_demo',false).gte('log_date',from).lte('log_date',to).order('log_date').limit(100);if(error)throw Error('records_unavailable');
  const counts=new Map<string,number>();for(const r of data||[])for(const raw of new Set(r.symptoms||[])){const k=clean(raw,60);if(k)counts.set(k,(counts.get(k)||0)+1)}
  const all=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));out.symptoms=all.slice(0,8).map(([name,count])=>({name,count}));out.omitted.symptoms=Math.max(0,all.length-8);out.loggedDays=(data||[]).length;
 }
 if(selected.includes('labs')){
  const {data:reports,error}=await db.from('reports').select('current_version_id').eq('user_id',uid).eq('status','verified').eq('is_demo',false).not('current_version_id','is',null).limit(300);if(error)throw Error('records_unavailable');
  const versions=(reports||[]).map(r=>r.current_version_id);
  const v=versions.length?await db.from('verifications').select('id').eq('user_id',uid).in('report_version_id',versions).is('invalidated_at',null):{data:[],error:null};if(v.error)throw Error('records_unavailable');
  const ids=(v.data||[]).map(r=>r.id);
  const o=ids.length?await db.from('observations').select('id,test_name,test_code,value_text,unit,ref_text,collection_date,range_status,kind').eq('user_id',uid).in('verification_id',ids).in('report_version_id',versions).eq('kind','lab').order('collection_date',{ascending:false,nullsFirst:false}).order('id').limit(500):{data:[],error:null};if(o.error)throw Error('records_unavailable');
  const all=[...new Map((o.data||[]).slice().reverse().map(r=>[(r.test_code||r.test_name)+'|'+(r.unit||''),r])).values()].sort((a,b)=>String(b.collection_date||'').localeCompare(String(a.collection_date||''))||a.test_name.localeCompare(b.test_name));
  out.labs=all.slice(0,7).map(r=>({name:clean(r.test_name,90),value:clean(r.value_text,80),unit:clean(r.unit,40),range:clean(r.ref_text,100),date:r.collection_date||null,status:r.range_status}));out.omitted.labs=Math.max(0,all.length-7);
 }
 if(selected.includes('evidence')){
  // Deterministic, cited guideline observations over the user's own records (no AI provider).
  const since=new Date(Date.parse(to)-90*86400000).toISOString().slice(0,10);
  const [p,l,r,prof]=await Promise.all([
   db.from('cycle_periods').select('start_date,end_date').eq('user_id',uid).eq('is_demo',false).lte('start_date',to).order('start_date',{ascending:false}).limit(40),
   db.from('daily_logs').select('log_date,symptoms,flow').eq('user_id',uid).eq('is_demo',false).gte('log_date',since).lte('log_date',to).limit(120),
   db.from('reports').select('current_version_id').eq('user_id',uid).eq('status','verified').eq('is_demo',false).not('current_version_id','is',null).limit(300),
   db.from('profiles').select('care_context').eq('id',uid).maybeSingle(),
  ]);
  if(p.error||l.error||r.error)throw Error('records_unavailable');
  const versions=(r.data||[]).map(x=>x.current_version_id);
  const v=versions.length?await db.from('verifications').select('id').eq('user_id',uid).in('report_version_id',versions).is('invalidated_at',null):{data:[],error:null};if(v.error)throw Error('records_unavailable');
  const vids=(v.data||[]).map(x=>x.id);
  const o=vids.length?await db.from('observations').select('test_code,test_name,value_numeric,value_text,unit,ref_low,ref_high,range_status,collection_date,kind').eq('user_id',uid).in('verification_id',vids).eq('kind','lab').limit(500):{data:[],error:null};if(o.error)throw Error('records_unavailable');
  const ev=buildEvidenceProfile({periods:p.data||[],logs:l.data||[],observations:o.data||[],today:to,profile:{pregnant:prof.data?.care_context==='pregnancy_possible',yearsSinceMenarche:null}});
  out.evidence=summarizeForVisit(ev,out.questions);out.questions=out.evidence.questions;
 }
 if(selected.includes('medications')){
  const {data,error}=await db.from('medication_reminders').select('medication_name,starts_on,ends_on').eq('user_id',uid).is('archived_at',null).lte('starts_on',to).limit(200);if(error)throw Error('records_unavailable');
  const names=[...new Set((data||[]).filter(r=>!r.ends_on||r.ends_on>=to).map(r=>clean(r.medication_name,80)))].filter(Boolean).sort();
  out.medications=names.slice(0,8);out.omitted.medications=Math.max(0,names.length-8);
 }
 return out;
}
export async function handle(req:Request){
 if(req.method!=='POST')return fail(req,405,'method_not_allowed');
 try{
 const b=await readJson(req,4000),db=admin();
 // Only a high-entropy, time-limited capability can open an explicitly shared snapshot.
 if(b.action==='read'){
  if(typeof b.token!=='string'||!/^[0-9a-f]{64}$/.test(b.token))return fail(req,404,'share_unavailable','This link is invalid, expired or revoked.');
  const {data,error}=await db.from('visit_summary_shares').select('snapshot,expires_at').eq('token_hash',await digest(b.token)).gt('expires_at',new Date().toISOString()).maybeSingle();
  if(error||!data)return fail(req,404,'share_unavailable','This link is invalid, expired or revoked.');
  return json(req,{summary:data.snapshot,expires_at:data.expires_at});
 }
 const auth=await requireUser(req);if(auth instanceof Response)return auth;const uid=auth.user.id;
 if(b.action==='revoke'){const {error}=await db.from('visit_summary_shares').delete().eq('user_id',uid);return error?fail(req,503,'revoke_failed'):json(req,{revoked:true})}
 if(b.action==='status'){const {data,error}=await db.from('visit_summary_shares').select('expires_at').eq('user_id',uid).gt('expires_at',new Date().toISOString()).maybeSingle();return error?fail(req,503,'share_status_unavailable'):json(req,{expires_at:data?.expires_at||null})}
 if(!['preview','share'].includes(b.action))return fail(req,400,'invalid_action');
 if((await billingState(uid)).plan!=='plus')return fail(req,403,'plus_required','Doctor Visit Summary is included in OvaCare Plus. Your original records remain available.');
 const summary=await collect(uid,b),hash=await digest(JSON.stringify(summary));
 if(b.action==='preview')return json(req,{summary,hash});
 if(b.confirm_share!==true||b.hash!==hash)return fail(req,409,'review_required','Your selection or records changed. Generate and review the summary again before sharing.');
 const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
 const now=new Date(),expires=new Date(now.getTime()+24*3600000).toISOString();
 const {error}=await db.from('visit_summary_shares').upsert({user_id:uid,token_hash:await digest(token),snapshot:summary,created_at:now.toISOString(),expires_at:expires},{onConflict:'user_id'});
 if(error)return fail(req,503,'share_failed','Could not create the link. Your existing records are unchanged.');
 return json(req,{token,expires_at:expires});
 }catch(e){return fail(req,e instanceof Error&&e.message==='selection_required'?400:503,'summary_unavailable',e instanceof Error&&e.message==='selection_required'?'Select the records you consent to include.':'Could not prepare the summary. Try again; your records remain available.')}
}
