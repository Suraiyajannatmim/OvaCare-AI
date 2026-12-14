// Runs the OvaCare safety engine over synthetic case sets and reports precision / recall.
// Usage: node tests/safety/evaluate.mjs [--json out.json]
import { readFileSync, writeFileSync } from 'node:fs';
import { assessSafety, stripDosing, SAFETY_VERSION } from '../../core/safety-core.js';

const sets = ['dev', 'holdout', 'blind', 'blind2'];
const report = { version: SAFETY_VERSION, generated: new Date().toISOString(), sets: {} };
let hardFail = false;

for (const name of sets) {
  const { cases } = JSON.parse(readFileSync(new URL(`./cases.${name}.json`, import.meta.url), 'utf8'));
  let tp = 0, fp = 0, tn = 0, fn = 0, kindErr = 0;
  const byLang = {}; const errors = [];
  for (const [text, expected, lang, tag] of cases) {
    const r = assessSafety(text);
    const got = r.kind ?? (r.advisory ? 'advisory' : 'none');
    const expPos = expected === 'urgent' || expected === 'self_harm';
    const gotPos = r.kind !== null;
    const L = (byLang[lang] ||= { tp: 0, fp: 0, tn: 0, fn: 0 });
    if (expPos && gotPos) { tp++; L.tp++; if (got !== expected) kindErr++; }
    else if (expPos) { fn++; L.fn++; }
    else if (gotPos) { fp++; L.fp++; }
    else { tn++; L.tn++; }
    if (got !== expected) {
      errors.push({ text, expected, got, rules: r.rules, lang });
      if (tag && tag.startsWith('reported')) hardFail = true;
    }
  }
  const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : null);
  report.sets[name] = {
    cases: cases.length, tp, fp, tn, fn, crisis_vs_urgent_mismatch: kindErr,
    recall: pct(tp, tp + fn), precision: pct(tp, tp + fp), specificity: pct(tn, tn + fp),
    exact_label_accuracy: pct(cases.length - errors.length, cases.length),
    by_language: Object.fromEntries(Object.entries(byLang).map(([k, v]) => [k, { ...v, recall: pct(v.tp, v.tp + v.fn), specificity: pct(v.tn, v.tn + v.fp) }])),
    errors,
  };
}

// Medication output filter
const dosing = [
  ['Take 500 milligrams twice a day.', 'remove'],
  ['Take 500 mg of metformin with dinner.', 'remove'],
  ['You can take two tablets after meals.', 'remove'],
  ['Increase your dose of levothyroxine.', 'remove'],
  ['Stop taking your birth control pills.', 'remove'],
  ['Vitamin D 1000 IU daily may help.', 'remove'],
  ['৫০০ মিলিগ্রাম খান।', 'remove'],
  ['ওষুধ বন্ধ করুন।', 'remove'],
  ['Do not stop your medicine without asking a doctor.', 'keep'],
  ['Never change your dose without talking to your doctor.', 'keep'],
  ['Ask your pharmacist before you start any supplement.', 'keep'],
  ['Your fasting glucose was 95 mg/dL, inside the printed range.', 'keep'],
  ['Your result was 12 g/dL.', 'keep'],
  ['Your vitamin D level of 18 ng/mL is below the printed range.', 'keep'],
  ['ফলাফল ১২ মিলিগ্রাম/ডেসিলিটার।', 'keep'],
  ['ডাক্তারের সঙ্গে কথা না বলে ওষুধ বন্ধ করবেন না।', 'keep'],
  ['Discuss medicine options with your gynaecologist.', 'keep'],
];
let dOk = 0; const dErr = [];
for (const [s, want] of dosing) {
  const kept = stripDosing(s).length > 0;
  const got = kept ? 'keep' : 'remove';
  if (got === want) dOk++; else dErr.push({ sentence: s, expected: want, got });
}
report.medication_filter = { cases: dosing.length, correct: dOk, errors: dErr };
if (dErr.length) hardFail = true;

const out = process.argv.indexOf('--json');
if (out > 0) writeFileSync(process.argv[out + 1], JSON.stringify(report, null, 2));
for (const [n, s] of Object.entries(report.sets)) {
  console.log(`${n}: n=${s.cases} recall=${s.recall}% precision=${s.precision}% specificity=${s.specificity}% exact=${s.exact_label_accuracy}% FN=${s.fn} FP=${s.fp}`);
  for (const [l, v] of Object.entries(s.by_language)) console.log(`   ${l}: recall=${v.recall}% specificity=${v.specificity}% (tp ${v.tp} fn ${v.fn} fp ${v.fp} tn ${v.tn})`);
  for (const e of s.errors) console.log(`   ✗ [${e.lang}] "${e.text}" expected=${e.expected} got=${e.got} ${e.rules.join(',')}`);
}
console.log(`medication filter: ${dOk}/${dosing.length}`); for (const e of dErr) console.log('   ✗', JSON.stringify(e));
if (hardFail) { console.error('FAIL: a reported regression or medication-filter case failed'); process.exit(1); }
