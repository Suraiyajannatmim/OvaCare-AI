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
