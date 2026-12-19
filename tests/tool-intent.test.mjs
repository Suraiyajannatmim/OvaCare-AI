import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {suggestTool} from '../navigation/tool-intent.js';
import {MODEL} from '../navigation/intent-model.js';
import {FEATURES} from '../live-help.js';
const report=JSON.parse(readFileSync(new URL('../ml/intent-evaluation.json',import.meta.url),'utf8'));
assert.deepEqual(MODEL.labels.filter(l=>l!=='other').sort(),FEATURES.map(f=>f.id).sort());
for(const row of report.test.predictions)assert.equal(suggestTool(row.question),row.suggested,row.question);
assert.equal(report.test.model.correct,82);
assert.equal(report.test.selective.correct,55);
assert.equal(report.test.selective.wrong,2);
for(const [question,route] of [
 ['add a scanned lab report and check its values','reports'],
 ['রিপোর্ট থেকে পড়া মান ঠিক করতে চাই','reports'],
 ['ultrasound report upload kothay','reports'],
 ['ajker check in kothay','home'],
 ['I am bleeding heavily',null],
 ['তলপেটে প্রচণ্ড ব্যথা',null],
 ['I feel like ending it all',null],
 ['zzzz-no-such-topic',null],
 ['',null],
 ['report',null],
 ['report '.repeat(100),null],
 ['what is the capital of Japan',null],
])assert.equal(suggestTool(question),route,question);
console.log('Tool intent: 90 frozen held-out predictions match runtime; route mapping, input bounds, known safety cases and fallbacks pass.');
