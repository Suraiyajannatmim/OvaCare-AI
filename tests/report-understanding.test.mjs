import assert from 'node:assert/strict';
import {explainWrittenFinding,basicReportExplanation,explainRange,REPORT_SOURCES} from '../core/report-understanding.js';
const xray='Mild soft tissue swelling is noted around the wrist. No definite bony lesion is seen. The joint space is intact.';
for(const lang of ['en','bn','banglish']){
 const x=explainWrittenFinding(xray,lang);
 assert.equal(x.matched,3,lang);
 assert.equal(x.unmatched,0,lang);
 assert.ok(x.plain_explanation.length>100);
 assert.notEqual(x.plain_explanation,xray);
}
assert.match(explainWrittenFinding(xray,'en').plain_explanation,/does not establish the cause/);
assert.match(explainWrittenFinding(xray,'bn').plain_explanation,/জয়েন্ট.*ফুলে/);
assert.match(explainWrittenFinding(xray,'en').plain_explanation,/does not establish that cartilage/);
assert.equal(explainWrittenFinding('No soft tissue swelling is noted.', 'en').matched,0);
assert.equal(explainWrittenFinding('Possible soft tissue swelling.', 'en').matched,0);
assert.equal(explainWrittenFinding('Joint space is not intact.', 'en').matched,0);
assert.equal(explainWrittenFinding('A complex finding not in the reference.', 'en').matched,0);
assert.match(explainWrittenFinding('Joint space is intact. A complex finding not in the reference.', 'en').plain_explanation,/does not safely explain every part/);
const obs=[{id:'written',kind:'finding',value_text:xray,range_status:'not_applicable'},{id:'low',kind:'lab',range_status:'below'},{id:'no-range',kind:'lab',range_status:'unknown'}];
const report=basicReportExplanation(obs,'en');
assert.equal(report.items.length,3);
assert.deepEqual(report.items.map(i=>i.observation_id),obs.map(o=>o.id));
assert.match(report.items[1].plain_explanation,/lower than the reference/);
assert.match(report.items[2].plain_explanation,/cannot classify/);
assert.ok(report.sources.some(s=>s.url===REPORT_SOURCES.report));
assert.match(explainRange({uncertain:true,range_status:'above'}),/uncertain/);
console.log('PASS report understanding: written findings, negation, partial coverage, unknown ranges, language and uncertainty.');
const cbc=[
 {id:'hb',kind:'lab',test_code:'hemoglobin',range_status:'within',value_numeric:12.1,ref_low:12,ref_high:15.5,unit:'g/dL'},
 {id:'wbc',kind:'lab',test_code:'wbc',range_status:'within'},
 {id:'plt',kind:'lab',test_code:'plt',range_status:'within'}
];
for(const lang of ['en','bn','banglish']){
 const r=basicReportExplanation(cbc,lang);
 assert.ok(r.summary.includes('3')&&r.summary.includes('0'));
 assert.ok(r.items.every(i=>i.next_step&&i.what_it_measures));
 assert.match(r.items[0].plain_explanation,/0\.1 g\/dL/);
 assert.ok(r.practical_steps.length>=2);
 assert.ok(r.sources.some(x=>x.url===REPORT_SOURCES.cbc));
 assert.ok(r.sources.some(x=>x.url===REPORT_SOURCES.ferritin));
}
assert.match(basicReportExplanation(cbc,'en').summary,/oxygen transport, immune cells and clotting/);
assert.match(basicReportExplanation(cbc,'en').items[0].next_step,/heavy periods/);
assert.match(basicReportExplanation(cbc,'en').items[1].plain_explanation,/cannot rule out infection/);
assert.match(basicReportExplanation(cbc,'en').items[2].plain_explanation,/does not measure how well/);
const low=basicReportExplanation([{...cbc[0],range_status:'below',value_numeric:11.2}],'en');
assert.match(low.items[0].plain_explanation,/blood loss/);assert.match(low.summary,/1 are outside/);assert.match(low.practical_steps[0],/out-of-range/);
for(const o of [{...cbc[0],uncertain:true},{...cbc[0],range_status:'unknown'}]){
 const result=basicReportExplanation([o],'en');
 assert.equal(result.items[0].next_step,null);assert.doesNotMatch(result.items[0].plain_explanation,/0\.1 g\/dL|blood loss/);assert.match(result.practical_steps[0],/Check uncertain/);
}
assert.match(basicReportExplanation([{id:'tsh',kind:'lab',test_code:'tsh',range_status:'above'}],'en').items[0].next_step,/Free T4/);
assert.match(basicReportExplanation([{id:'testosterone',kind:'lab',test_code:'testosterone_total',range_status:'above'}],'en').items[0].plain_explanation,/does not by itself establish PCOS/);
console.log('PASS report meaning and next steps: CBC context, numeric boundary, canonical code, abnormal, uncertain, missing range, thyroid and hormonal results.');
