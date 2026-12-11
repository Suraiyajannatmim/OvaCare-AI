import { admin,fail,json,quota,readJson,requireUser,userPlan,HttpError } from '../lib/http.ts';
import { geminiGenerate,groqChat,selectModels,parseModelJson } from '../lib/ai.ts';
const slots=['breakfast','lunch','snack','dinner'] as const;
type Item={id:string;slot:typeof slots[number];meal:string;foods:string[];cost:number;note:string};
const C:Item[]=[
{id:'b1',slot:'breakfast',meal:'Roti, boiled egg and vegetable bhaji',foods:['wheat','egg'],cost:1,note:'Grains, vegetables and a protein source.'},
{id:'b2',slot:'breakfast',meal:'Chira, banana and plain yogurt',foods:['rice','dairy'],cost:1,note:'Grains, fruit and dairy.'},
{id:'b3',slot:'breakfast',meal:'Roti, masoor dal and cucumber',foods:['wheat','lentils'],cost:1,note:'Grains, pulses and vegetables.'},
{id:'b4',slot:'breakfast',meal:'Oats, banana and roasted chickpeas',foods:['oats','chickpeas'],cost:2,note:'Whole grains, fruit and pulses.'},
{id:'b5',slot:'breakfast',meal:'Rice, mixed vegetables and chickpea bhuna',foods:['rice','chickpeas'],cost:1,note:'Grains, vegetables and pulses.'},
{id:'b6',slot:'breakfast',meal:'Roti, tofu bhurji and tomato',foods:['wheat','soy'],cost:2,note:'Grains, vegetables and plant protein.'},
{id:'l1',slot:'lunch',meal:'Rice, chicken curry, dal and cucumber salad',foods:['rice','chicken','lentils'],cost:2,note:'A mixed meal with protein and vegetables.'},
{id:'l2',slot:'lunch',meal:'Rice, fish curry, lau and dal',foods:['rice','fish','lentils'],cost:2,note:'A varied meal with fish, pulses and vegetables.'},
{id:'l3',slot:'lunch',meal:'Rice, egg curry and shak',foods:['rice','egg'],cost:1,note:'Grains, protein and leafy vegetables.'},
{id:'l4',slot:'lunch',meal:'Rice, masoor dal, mixed vegetables and salad',foods:['rice','lentils'],cost:1,note:'Grains, pulses and varied vegetables.'},
{id:'l5',slot:'lunch',meal:'Roti, chickpea curry and cucumber salad',foods:['wheat','chickpeas'],cost:1,note:'Grains, pulses and vegetables.'},
{id:'l6',slot:'lunch',meal:'Rice, tofu and mixed vegetable curry',foods:['rice','soy'],cost:2,note:'Grains, plant protein and vegetables.'},
{id:'l7',slot:'lunch',meal:'Roti, chicken curry and mixed vegetables',foods:['wheat','chicken'],cost:2,note:'Grains, protein and vegetables.'},
{id:'s1',slot:'snack',meal:'Guava and roasted chola',foods:['chickpeas'],cost:1,note:'Fruit and pulses.'},
{id:'s2',slot:'snack',meal:'Seasonal fruit such as papaya or banana',foods:[],cost:1,note:'A simple optional fruit snack.'},
{id:'s3',slot:'snack',meal:'Plain yogurt and seasonal fruit',foods:['dairy'],cost:2,note:'Dairy and fruit.'},
{id:'s4',slot:'snack',meal:'Boiled egg and cucumber',foods:['egg'],cost:1,note:'Protein and vegetables.'},
{id:'d1',slot:'dinner',meal:'Roti, fish curry and mixed vegetables',foods:['wheat','fish'],cost:2,note:'Grains, fish and vegetables.'},
{id:'d2',slot:'dinner',meal:'Vegetable khichuri with masoor dal and cucumber',foods:['rice','lentils'],cost:1,note:'Grains, pulses and vegetables.'},
{id:'d3',slot:'dinner',meal:'Roti, chicken curry and shak',foods:['wheat','chicken'],cost:2,note:'Grains, protein and leafy vegetables.'},
{id:'d4',slot:'dinner',meal:'Roti, chickpeas and vegetable curry',foods:['wheat','chickpeas'],cost:1,note:'Grains, pulses and vegetables.'},
{id:'d5',slot:'dinner',meal:'Rice, egg curry and mixed vegetables',foods:['rice','egg'],cost:1,note:'Grains, protein and vegetables.'},
{id:'d6',slot:'dinner',meal:'Rice, tofu and stir-cooked vegetables',foods:['rice','soy'],cost:2,note:'Grains, plant protein and vegetables.'}
];
function sig(p:any){return JSON.stringify([p.care_food_style,p.meal_budget,p.meal_allergy_status,[...(p.meal_avoid||[])].sort(),p.care_context,[...(p.care_condition_codes||[])].sort(),[...(p.care_confirmed_codes||[])].sort()])}
function eligible(p:any){const codes=p.care_condition_codes||[],confirmed=p.care_confirmed_codes||[];return p.meal_allergy_status==='none'&&p.care_context==='none'&&['mixed','vegetarian','vegan'].includes(p.care_food_style)&&codes.every((k:string)=>confirmed.includes(k)&&!['ovarian_mass','hyperthyroidism','thyroid_unspecified','other'].includes(k))}
export async function handle(req:Request):Promise<Response>{
 if(req.method!=='POST')return fail(req,405,'method_not_allowed');
 const auth=await requireUser(req);if(auth instanceof Response)return auth;
 const uid=auth.user.id,db=admin();
 try{
 const body=await readJson(req,3000);const date=String(body.date||''),today=new Date(Date.now()+21600000).toISOString().slice(0,10);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||date<today||date>new Date(Date.parse(today)+6*86400000).toISOString().slice(0,10))return fail(req,400,'invalid_date','Choose today or one of the next six days.');
 const {data:p,error}=await db.from('profiles').select('care_food_style,meal_budget,meal_avoid,meal_allergy_status,care_context,care_condition_codes,care_confirmed_codes,date_of_birth').eq('id',uid).single();
 if(error||!p)return fail(req,404,'profile_missing');
 if(!eligible(p))return fail(req,422,'clinical_review','Complete food preferences and confirm no allergies or special diet. Individual clinical advice takes priority.');
 if(body.consent!==true)return fail(req,403,'consent_required','Choose whether to share limited preferences with the AI providers.');
 const age=p.date_of_birth?Math.floor((Date.now()-Date.parse(p.date_of_birth))/31557600000):null;
 if(age===null||!Number.isFinite(age)||age<18)return fail(req,422,'adult_only','This meal feature is for adults.');
 const forbidden=new Set<string>(p.meal_avoid||[]);
 if(p.care_food_style!=='mixed'){forbidden.add('fish');forbidden.add('chicken')}
 if(p.care_food_style==='vegan'){forbidden.add('egg');forbidden.add('dairy')}
 let allowed=C.filter(x=>!x.foods.some(f=>forbidden.has(f))&&(p.meal_budget!=='affordable'||x.cost===1));
 if(slots.some(s=>!allowed.some(x=>x.slot===s)))return fail(req,422,'no_matching_meals','The food catalog has too few matching options. Use your own suitable meals or review preferences; do not remove medically required restrictions.');
 const signature=sig(p);
 const {data:existing}=await db.from('personal_meal_plans').select('meals,profile_signature,provider').eq('user_id',uid).eq('log_date',date).maybeSingle();
 if(existing&&existing.profile_signature===signature&&body.regenerate!==true)return json(req,{...existing,cached:true});
 if((await userPlan(uid))!=='premium')return fail(req,403,'plus_required','Personalized AI meal generation is included in OvaCare Plus. Basic meal ideas and saved plans remain available.');
 if(!(await quota(uid,'meal_plan','premium')))return fail(req,429,'quota_exceeded','Daily meal generation limit reached. Existing plans are still available.');
 const prompt='Select one allowed ID for each meal slot for an adult in Bangladesh. Return ONLY a JSON object with keys breakfast,lunch,snack,dinner, each a string ID from the matching slot. Choose varied meals, balance food preferences and budget, avoid repetitive protein when possible. No medical advice, no additional ingredients, amounts, medicine, or calorie targets. Data: '+JSON.stringify({age_band:age<30?'18-29':age<50?'30-49':'50+',conditions:p.care_confirmed_codes||[],style:p.care_food_style,budget:p.meal_budget,day:date,allowed:allowed.map(x=>({id:x.id,slot:x.slot,meal:x.meal,cost:x.cost}))});
 const validate=(raw:string)=>{try{const parsed=parseModelJson(raw);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return null;const result:Record<string,Item>={};for(const slot of slots){const item=allowed.find(x=>x.slot===slot&&x.id===parsed[slot]);if(!item)return null;result[slot]=item}return result}catch{return null}};
 let picked:Record<string,Item>|null=null,provider='catalog';
 try{const sel=await selectModels();if(sel.gemini.model){try{picked=validate(await geminiGenerate(sel.gemini.model,{parts:[{text:prompt}],json:true,temperature:0.6,maxTokens:1024,timeoutMs:25000}));if(picked)provider='gemini'}catch{/* fallback */}}if(!picked&&sel.groq.chat){try{picked=validate(await groqChat(sel.groq.chat,[{role:'user',content:prompt}],{json:true,temperature:0.5,maxTokens:1024,timeoutMs:20000}));if(picked)provider='groq'}catch{/* fallback */}}}catch{/* fallback */}
 if(!picked){picked={};const n=Math.floor(Date.parse(date)/86400000);for(const slot of slots){const choices=allowed.filter(x=>x.slot===slot);picked[slot]=choices[n%choices.length]}}
 const meals=Object.fromEntries(slots.map(s=>[s,{id:picked![s].id,meal:picked![s].meal,note:picked![s].note}]));
 const {error:writeError}=await db.from('personal_meal_plans').upsert({user_id:uid,log_date:date,meals,profile_signature:signature,provider,updated_at:new Date().toISOString()},{onConflict:'user_id,log_date'});
 if(writeError)return fail(req,500,'save_failed','Could not save meal plan.');
 return json(req,{meals,profile_signature:signature,provider,cached:false});
 }catch(e){if(e instanceof HttpError)return fail(req,e.status,e.code,e.message);return fail(req,500,'internal_error','Could not generate meal plan.')}
}