
import { admin, billingState, fail, json, readJson, requireUser, UUID_RE } from '../lib/http.ts';
export async function handle(req:Request){
 if(req.method!=='POST')return fail(req,405,'method_not_allowed');
 const auth=await requireUser(req);if(auth instanceof Response)return auth;const uid=auth.user.id,db=admin();
 try{
 const b=await readJson(req,3000);const action=b.action||'state';
 if(action==='state'){const state=await billingState(uid);const {data,error}=await db.from('billing_orders').select('id,plan,billing_cycle,amount_bdt,payment_mode,payment_method,status,created_at,paid_at').eq('user_id',uid).eq('status','paid').order('paid_at',{ascending:false}).limit(50);if(error)return fail(req,500,'history_unavailable');return json(req,{...state,history:data||[]})}
 let rpc='',args:any={p_user:uid};
 if(action==='checkout'){if(!['monthly','yearly'].includes(b.cycle))return fail(req,400,'invalid_cycle');const plan=b.plan==null?'plus':b.plan;if(!['plus','care'].includes(plan))return fail(req,400,'invalid_plan');rpc='billing_checkout';args.p_cycle=b.cycle;args.p_plan=plan}
 else if(action==='simulate'){if(!UUID_RE.test(String(b.order_id))||!['bkash','nagad','card'].includes(b.method))return fail(req,400,'invalid_order');rpc='billing_simulate';args.p_order=b.order_id;args.p_method=b.method}
 else if(action==='cancel'||action==='preference'){rpc='billing_manage';args.p_action=action;args.p_cycle=b.cycle||null}
 else return fail(req,400,'invalid_action');
 const {data,error}=await db.rpc(rpc,args);if(error){const safe=['Demo checkout disabled','Plus is already active','This plan is already active','Downgrade takes effect at renewal','Invalid plan','Order expired','Order not found','Invalid billing cycle','Invalid demo method','Invalid subscription action'];return fail(req,409,'billing_action_failed',safe.includes(error.message)?error.message:'Subscription action could not be completed. Refresh and try again.')}
 return json(req,{result:data});
 }catch{return fail(req,500,'billing_unavailable','Subscription service unavailable. Your health records remain accessible.')}
}
export async function summary(req:Request){
 if(req.method!=='POST')return fail(req,405,'method_not_allowed');
 const auth=await requireUser(req);if(auth instanceof Response)return auth;const uid=auth.user.id,db=admin();
 try{
 if((await billingState(uid)).plan!=='plus')return fail(req,403,'plus_required','Health progress summaries are included in OvaCare Plus.');
 const b=await readJson(req,1000),days=[30,90].includes(b.days)?b.days:90;
 const now=new Date(Date.now()+21600000).toISOString().slice(0,10),from=new Date(Date.parse(now)-(days-1)*86400000).toISOString().slice(0,10);
 const [logs,periods,checks,medChecks,reports,profile]=await Promise.all([
 db.from('daily_logs').select('log_date,mood,symptoms,flow,sleep_hours,water_glasses,activity_minutes,weight_kg').eq('user_id',uid).eq('is_demo',false).gte('log_date',from).lte('log_date',now).order('log_date').limit(100),
 db.from('cycle_periods').select('start_date,end_date').eq('user_id',uid).eq('is_demo',false).gte('start_date',from).lte('start_date',now).order('start_date').limit(100),
 db.from('care_daily_checks').select('log_date,task_code').eq('user_id',uid).gte('log_date',from).lte('log_date',now).eq('completed',true).limit(1500),
 db.from('medication_checkins').select('status').eq('user_id',uid).gte('log_date',from).lte('log_date',now).limit(3000),
 db.from('reports').select('current_version_id').eq('user_id',uid).eq('status','verified').eq('is_demo',false).not('current_version_id','is',null).limit(200),
 db.from('profiles').select('care_condition_codes,care_confirmed_codes').eq('id',uid).single()
 ]);
 if([logs,periods,checks,medChecks,reports,profile].some(r=>r.error))return fail(req,500,'summary_unavailable');
 const versions=(reports.data||[]).map(r=>r.current_version_id);
 const v=versions.length?await db.from('verifications').select('id').eq('user_id',uid).in('report_version_id',versions).is('invalidated_at',null):{data:[],error:null};
 if(v.error)return fail(req,500,'summary_unavailable');
 const ids=(v.data||[]).map(r=>r.id);
 const o=ids.length?await db.from('observations').select('test_name,test_code,value_numeric,value_text,unit,collection_date,range_status').eq('user_id',uid).in('verification_id',ids).gte('collection_date',from).lte('collection_date',now).order('collection_date').limit(500):{data:[],error:null};
 if(o.error)return fail(req,500,'summary_unavailable');
 const groups=new Map<string,any[]>();
 for(const row of o.data||[]){if(!row.unit||row.value_numeric==null||!Number.isFinite(Number(row.value_numeric)))continue;const k=(row.test_code||row.test_name.toLowerCase())+'|'+row.unit;if(!groups.has(k))groups.set(k,[]);groups.get(k)!.push(row)}
 const comparisons=[...groups.values()].filter(r=>r.length>1&&r[0].collection_date!==r.at(-1).collection_date).map(r=>({test:r[0].test_name,unit:r[0].unit,first:r[0].value_text,first_date:r[0].collection_date,last:r.at(-1).value_text,last_date:r.at(-1).collection_date,count:r.length})).slice(0,30);
 const mood=(logs.data||[]).reduce((a:any,r:any)=>{if(['low','uneasy','okay','good','great'].includes(r.mood))a[r.mood]=(a[r.mood]||0)+1;return a},{});
 const average=(key:string)=>{const values=(logs.data||[]).map((r:any)=>r[key]).filter((n:any)=>n!==null&&n!==undefined&&Number.isFinite(Number(n))).map(Number);return {days:values.length,average:values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length*10)/10:null}};
 return json(req,{from,to:now,days,mood,logged_days:(logs.data||[]).length,period_starts:(periods.data||[]).length,wellness:{sleep:average('sleep_hours'),water:average('water_glasses'),movement:average('activity_minutes')},completed_tasks:(checks.data||[]).length,medication:{taken:(medChecks.data||[]).filter(r=>r.status==='taken').length,skipped:(medChecks.data||[]).filter(r=>r.status==='skipped').length},conditions:profile.data,comparisons,limitations:'Self-reported records and confirmed transcriptions only. Missing data is not assumed normal or missed. Changes are descriptive, not clinical interpretation. Lab ranges can differ. Up to 500 lab values included.'});
 }catch{return fail(req,500,'summary_unavailable','Could not generate health summary.')}
}
