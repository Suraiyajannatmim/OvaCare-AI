// Guest AI Guide answer selection (live.js demoGuideAnswer): on-topic questions in English,
// Bangla and Banglish must use the expected knowledge-base entries; unsupported questions must
// return the "no matching summary" message with no sources.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const root=new URL('../',import.meta.url);
const src=await readFile(new URL('live.js',root),'utf8');
const a=src.indexOf('const DEMO_GUIDE_EXPAND'),b=src.indexOf('/* Guest demo is a separate in-memory workspace.');
assert.ok(a>0&&b>a,'demo guide block found in live.js');
const dir=await mkdtemp(path.join(tmpdir(),'ova-guide-'));
const mod=path.join(dir,'demo-guide.mjs');
await writeFile(mod,`import {retrieve} from ${JSON.stringify(new URL('core/knowledge.js',root).href)};\nimport {assessSafety,advisoryNote} from ${JSON.stringify(new URL('core/safety-core.js',root).href)};\n${src.slice(a,b)}\nexport {demoGuideAnswer};\n`);
const {demoGuideAnswer}=await import(mod);
const {isDosingSentence}=await import(new URL('core/safety-core.js',root).href);

// [language, question, expected entry ids in order ('' = no match)]
const cases=[
 ['en','What is PCOS?','pcos-what+pcos-name'],['en','How is PCOS diagnosed?','pcos-diagnosis'],['en','Is my cycle regular? It is 45 days long','cycle-irregular+cycle-normal'],
 ['en','Why is my hemoglobin low?','anaemia'],['en','My periods are very heavy, is that normal?','heavy-periods+cycle-irregular'],['en','Period pain relief','period-pain'],
 ['en','Can I take metformin?','medicines'],['en','How much metformin should I take?','medicines'],['en','What foods help PCOS?','lifestyle-pcos+bd-food'],
 ['en','I feel anxious and sad all the time','mental-health'],['en','Should I check my thyroid?','thyroid'],['en','Does PCOS cause diabetes?','glucose'],
 ['en','vitamin D deficiency','vitd'],['en','What are warning signs in pregnancy?','ectopic'],['en','I have a headache and swelling, I am 30 weeks pregnant','preeclampsia'],
 ['en','pregnant with low hemoglobin','anaemia'],['en','Can I take metformin while pregnant?','medicines'],
 ['bn','পিসিওএস কী?','pcos-what'],['bn','আমার মাসিক অনিয়মিত কেন?','cycle-irregular'],['bn','মাসিকের সময় খুব বেশি রক্ত যায়','heavy-periods'],
 ['bn','হিমোগ্লোবিন কম হলে কী হয়?','anaemia'],['bn','আমার মন খারাপ থাকে','mental-health'],['bn','থাইরয়েড পরীক্ষা কি করা উচিত?','thyroid'],
 ['bn','মাসিকের ব্যথা কমাতে কী করব?','period-pain'],
 ['banglish','amar period irregular keno?','cycle-irregular'],['banglish','mashik er somoy onek betha','period-pain'],['banglish','ami ki metformin khete pari?','medicines'],
 ['banglish','khub beshi blood jay period e','heavy-periods'],['banglish','pcos hole ki khabar khabo?','lifestyle-pcos+bd-food'],['banglish','hemoglobin kom hole ki hoy?','anaemia'],
 // unsupported: off-topic, out-of-scope medical, pregnancy topics the knowledge base does not cover
 ['en','What is the capital of France?',''],['en','Who won the football match?',''],['en','Write me a Python script',''],['en','hello',''],['en','Best phone under 20000 taka',''],
 ['en','My knee hurts after running',''],['en','What does a CBC test show?',''],['en','Do I have cancer?',''],['en','What is endometriosis?',''],['en','',''],
 ['bn','আজকে আবহাওয়া কেমন?',''],['banglish','ami tomake bhalobashi',''],['en','I am pregnant, what foods are good?',''],['bn','গর্ভাবস্থায় কী খাব?',''],
 ['banglish','ami pregnant, ki khabo?',''],['en','Is PCOS a reason I cannot get pregnant?',''],
];
const head={en:'not live AI',bn:'লাইভ এআই নয়',banglish:'live AI na'};
const none={en:'no matching summary found',bn:'মিল থাকা কোনো সারাংশ পাওয়া যায়নি',banglish:'mil thaka kono summary pawa jayni'};
let answered=0,declined=0;
for(const [lang,q,expected] of cases){
 const r=demoGuideAnswer(q,lang);
 assert.equal(r.citations.map(c=>c.id).join('+'),expected,`${lang}: ${q}`);
 const refs=[...new Set((r.content.match(/\[K\d+\]/g)||[]))];
 assert.deepEqual(refs,r.citations.map(c=>`[${c.ref}]`),'every cited reference has a source and vice versa: '+q);
 assert.ok(!r.content.split(/(?<=[.!?।])\s+/).some(isDosingSentence),'no dosing sentence in demo answer: '+q);
 assert.match(r.content,/999|৯৯৯/,'999 guidance present: '+q);
 if(expected){answered++;assert.ok(r.content.includes(head[lang]),'discloses not live AI: '+q);assert.ok(r.citations.every(c=>/^https:\/\//.test(c.url)&&c.title),'sources have titles and links')}
 else{declined++;assert.ok(r.content.includes(none[lang]),'declines in the chosen language: '+q)}
}
console.log(`PASS guide-demo-eval: ${answered} answered from the expected knowledge-base entries, ${declined} unsupported questions declined with no sources (English, Bangla, Banglish).`);
