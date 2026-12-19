// Reproducible, dependency-free multinomial logistic regression; no external API.
import {readFileSync,writeFileSync} from 'node:fs';
import {extractFeatures, vectorize, probabilities, infer, words} from '../navigation/intent-features.js';
import {assessSafety} from '../core/safety-core.js';
const root = new URL('../',import.meta.url);
const data = JSON.parse(readFileSync(new URL('ml/intent-examples.json',root),'utf8'));
const labels=Object.keys(data);
const splits={train:[],validation:[],test:[]};
const seen=new Set();
for(const [label,parts] of Object.entries(data)) for(const [split,langs] of Object.entries(parts)) for(const [lang,questions] of Object.entries(langs)) for(const text of questions){
  const key=words(text).join(' ');
  if(seen.has(key)) throw Error('Duplicate normalized example: '+text);
  seen.add(key);splits[split].push({text,label,lang});
}
const freq=new Map();
for(const row of splits.train) for(const f of extractFeatures(row.text)) freq.set(f,(freq.get(f)||0)+1);
const features=[...freq].filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)).slice(0,3500).map(([f])=>f);
const vocab=new Map(features.map((f,i)=>[f,i]));
const idf=features.map(f=>+Math.log(1+(splits.train.length+1)/(freq.get(f)+1)).toFixed(6));
const train=splits.train.map(r=>({...r,x:vectorize(r.text,vocab,idf).entries,y:labels.indexOf(r.label)}));
const W=features.map(()=>Array(labels.length).fill(0)),b=Array(labels.length).fill(0);
let seed=20261220;
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
const epochs=180;
for(let epoch=0;epoch<epochs;epoch++){
 const shuffled=[...train];for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
 const lr=0.42/(1+epoch/110);
 for(const row of shuffled){
  const logits=b.slice();
  for(const [i,v] of row.x)for(let c=0;c<labels.length;c++) logits[c]+=W[i][c]*v;
  const p=probabilities(logits);const error=p.map((x,c)=>x-(c===row.y?1:0));
  for(let c=0;c<labels.length;c++)b[c]-=lr*error[c]*0.3;
  for(const [i,v] of row.x)for(let c=0;c<labels.length;c++) W[i][c]-=lr*(error[c]*v+0.0007*W[i][c]);
 }
}
const scale=1000;
const model={version:'2026-12-20.1',labels,features,idf,scale,biases:b.map(x=>Math.round(x*scale)),weights:W.map(row=>row.map(x=>Math.round(x*scale))),threshold:0,margin:0,minMatched:4};
function accepted(row,p,threshold,margin){
 const safety=assessSafety(row.text);
 return !safety.kind&&!safety.advisory&&p.label!=='other'&&p.matched>=model.minMatched&&p.score>=threshold&&p.margin>=margin;
}
const valid=splits.validation.map(r=>({...r,p:infer(r.text,model,vocab)}));
let best=null;
for(const threshold of [.3,.4,.5,.6,.7,.8,.9])for(const margin of [.05,.1,.2,.3]){
 const a=valid.filter(r=>accepted(r,r.p,threshold,margin));
 const correct=a.filter(r=>r.label===r.p.label).length;
 const wrong=a.length-correct;
 const candidate={threshold,margin,correct,wrong,accepted:a.length};
 if(!best||candidate.wrong<best.wrong||(candidate.wrong===best.wrong&&candidate.correct>best.correct))best=candidate;
}
model.threshold=best.threshold;model.margin=best.margin;
// Fixed exact-token baseline: explicit help-topic keywords; ties/no tokens -> other.
// The baseline is not the legacy full-text Help Center search.
const kw={
 home:'home dashboard checkin streak হোম ড্যাশবোর্ড চেকইন',cycle:'cycle period calendar bleeding symptom log মাসিক পিরিয়ড ক্যালেন্ডার উপসর্গ',
 analytics:'analytics statistics pattern chart trend analysis পরিসংখ্যান গড় চার্ট বিশ্লেষণ',assessment:'pcos screening questionnaire assessment স্ক্রিনিং প্রশ্নমালা মূল্যায়ন',
 reports:'report reports lab upload scan রিপোর্ট আপলোড স্ক্যান পরীক্ষা',timeline:'timeline history chronolog timeline ইতিহাস টাইমলাইন',
 guide:'chat chatbot ai guide question ask চ্যাট প্রশ্ন গাইড',plan:'plan routine goals tasks পরিকল্পনা রুটিন লক্ষ্য',
 doctors:'doctor doctors gynecologist specialist clinic find ডাক্তার চিকিৎসক বিশেষজ্ঞ',care:'appointment appointments followup reminder বুকিং অ্যাপয়েন্টমেন্ট ফলোআপ রিমাইন্ডার',
 supplements:'supplement supplements vitamins vitamin interaction সাপ্লিমেন্ট ভিটামিন',visit:'pdf summary export share doctorvisit পিডিএফ সামারি সারাংশ শেয়ার'
};
const sets=Object.fromEntries(Object.entries(kw).map(([k,v])=>[k,new Set(words(v))]));
function baseline(text){const ws=new Set(words(text));const ranked=Object.entries(sets).map(([label,s])=>[label,[...ws].filter(w=>s.has(w)).length]).sort((a,b)=>b[1]-a[1]);return ranked[0][1]&&ranked[0][1]>ranked[1][1]?ranked[0][0]:'other';}
function metrics(rows,prediction){
 const out=rows.map(r=>({...r,pred:prediction(r)}));
 const correct=out.filter(r=>r.label===r.pred).length;
 const macroF1=labels.reduce((acc,l)=>{
  const tp=out.filter(r=>r.label===l&&r.pred===l).length,fp=out.filter(r=>r.label!==l&&r.pred===l).length,fn=out.filter(r=>r.label===l&&r.pred!==l).length;
  return acc+(2*tp/(2*tp+fp+fn||1));
 },0)/labels.length;
 return {n:rows.length,correct,accuracy:+(correct/rows.length).toFixed(4),macroF1:+macroF1.toFixed(4)};
}
const test=splits.test.map(r=>({...r,p:infer(r.text,model,vocab)}));
function selective(rows){const a=rows.filter(r=>accepted(r,r.p,model.threshold,model.margin));return {n:rows.length,accepted:a.length,correct:a.filter(r=>r.p.label===r.label).length,wrong:a.filter(r=>r.p.label!==r.label).length,withheld:rows.length-a.length};}
const evaluation={version:model.version,seed:20261220,epochs,features:features.length,splitCounts:Object.fromEntries(Object.entries(splits).map(([k,v])=>[k,v.length])),threshold:best,test:{model:metrics(test,r=>r.p.label),fixedKeywordBaseline:metrics(test,r=>baseline(r.text)),selective:selective(test),byLanguage:Object.fromEntries(['en','bn','banglish'].map(l=>{const rows=test.filter(r=>r.lang===l);return [l,{model:metrics(rows,r=>r.p.label),fixedKeywordBaseline:metrics(rows,r=>baseline(r.text)),selective:selective(rows)}]})),predictions:test.map(r=>({label:r.label,language:r.lang,question:r.text,prediction:r.p.label,score:+r.p.score.toFixed(4),margin:+r.p.margin.toFixed(4),suggested:accepted(r,r.p,model.threshold,model.margin)?r.p.label:null,baseline:baseline(r.text)}))}};
const artifact='// GENERATED by scripts/train-tool-intent.mjs. Do not edit manually.\nexport const MODEL = '+JSON.stringify(model)+';\n';
const evalText=JSON.stringify(evaluation,null,2)+'\n';
if(process.argv.includes('--check')){
 for(const [path,want] of [['navigation/intent-model.js',artifact],['ml/intent-evaluation.json',evalText]])if(readFileSync(new URL(path,root),'utf8')!==want)throw Error(path+' differs from deterministic training output');
}else{writeFileSync(new URL('navigation/intent-model.js',root),artifact);writeFileSync(new URL('ml/intent-evaluation.json',root),evalText);}
console.log(JSON.stringify({...evaluation,test:{...evaluation.test,predictions:undefined}},null,2));
