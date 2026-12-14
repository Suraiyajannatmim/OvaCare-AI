import assert from 'node:assert/strict';
import { buildEvidenceProfile, cycleStats, labTrends } from '../core/cycle-intelligence.js';
const starts = (arr) => arr.map((d) => ({ start_date: d }));
const ids = (p) => p.items.map((i) => i.id);

// 1. Regular cycles → within range, no discuss items
let p = buildEvidenceProfile({ periods: starts(['2026-06-01','2026-06-29','2026-07-27','2026-08-24','2026-09-21','2026-10-19','2026-11-16']), logs: [], observations: [], today: '2026-12-01', profile: { yearsSinceMenarche: 10 } });
assert.equal(p.cycle.median, 28); assert.equal(p.cycle.variation, 0);
assert.ok(ids(p).includes('cycle.within_range')); assert.equal(p.discuss.length, 0);
assert.equal(p.confidence, 'limited');

// 2. Irregular long cycles + >90-day gap + hirsutism, no labs → discuss + missing exclusion tests
const logs = Array.from({ length: 5 }, (_, i) => ({ log_date: `2026-11-${String(10 + i).padStart(2, '0')}`, symptoms: ['Unwanted hair growth'] }));
p = buildEvidenceProfile({ periods: starts(['2025-12-01','2026-02-20','2026-06-10','2026-08-01','2026-10-15']), logs, observations: [], today: '2026-12-01', profile: { yearsSinceMenarche: 8 } });
assert.ok(ids(p).includes('cycle.outside_range')); assert.ok(ids(p).includes('cycle.over_90')); assert.ok(ids(p).includes('symptom.hirsutism'));
assert.ok(ids(p).includes('cycle.few_per_year'));
for (const m of ['missing.tsh', 'missing.prolactin', 'missing.fsh', 'missing.ohp17', 'missing.glycaemic']) assert.ok(p.missing.some((x) => x.id === m), m);
assert.ok(p.discuss.length >= 3);
assert.ok(p.items.every((i) => i.sources.every((s) => p.sources[s])), 'every source id resolves');

// 3. Adolescent 1–3 years post menarche: 40-day cycles are within the 21–45 range
p = buildEvidenceProfile({ periods: starts(['2026-01-01','2026-02-10','2026-03-22','2026-05-01']), today: '2026-05-20', profile: { yearsSinceMenarche: 2 } });
assert.ok(ids(p).includes('cycle.within_range'));

// 4. Pregnancy pauses cycle criteria
p = buildEvidenceProfile({ periods: starts(['2026-01-01','2026-03-15','2026-06-30','2026-09-01']), today: '2026-12-01', profile: { pregnant: true } });
assert.ok(ids(p).includes('context.not_applicable')); assert.ok(!ids(p).includes('cycle.outside_range')); assert.ok(!ids(p).includes('cycle.late'));

// 5. Labs: HbA1c prediabetes range, testosterone high, TSH trend crossing range
const obs = [
  { test_code: 'hba1c', test_name: 'HbA1c', value_text: '6.0', unit: '%', collection_date: '2026-10-01' },
  { test_code: 'testosterone_total', test_name: 'Total testosterone', value_text: '0.9', unit: 'ng/mL', ref_high: 0.6, ref_low: 0.1, collection_date: '2026-10-01' },
  { test_code: 'tsh', test_name: 'TSH', value_text: '3.1', unit: 'mIU/L', ref_low: 0.4, ref_high: 4.0, collection_date: '2026-03-01' },
  { test_code: 'tsh', test_name: 'TSH', value_text: '5.6', unit: 'mIU/L', ref_low: 0.4, ref_high: 4.0, collection_date: '2026-10-01' },
];
p = buildEvidenceProfile({ periods: starts(['2026-01-01','2026-02-15','2026-04-05','2026-05-25','2026-07-20']), observations: obs, today: '2026-12-01', profile: { yearsSinceMenarche: 9 } });
for (const i of ['lab.glycaemic', 'lab.androgen_high', 'lab.exclusion.tsh', 'trend.tsh']) assert.ok(ids(p).includes(i), i);
const tsh = labTrends(obs).find((t) => t.test_code === 'tsh'); assert.equal(tsh.direction, 'up'); assert.equal(tsh.crossed_range, true);
assert.ok(!p.missing.some((m) => m.id === 'missing.glycaemic'));

// 6. Fasting glucose in mmol/L is converted before applying ADA mg/dL thresholds
p = buildEvidenceProfile({ periods: [], observations: [{ test_code: 'glucose_fasting', test_name: 'FBS', value_text: '6.4', unit: 'mmol/L', collection_date: '2026-10-01' }], today: '2026-12-01' });
assert.ok(ids(p).includes('lab.glycaemic'));
p = buildEvidenceProfile({ periods: [], observations: [{ test_code: 'glucose_fasting', test_name: 'FBS', value_text: '5.0', unit: 'mmol/L', collection_date: '2026-10-01' }], today: '2026-12-01' });
assert.ok(!ids(p).includes('lab.glycaemic'));

// 7. Unit change prevents a fake trend
assert.equal(labTrends([{ test_code: 'vitamin_d', value_text: '20', unit: 'ng/mL', collection_date: '2026-01-01' }, { test_code: 'vitamin_d', value_text: '60', unit: 'nmol/L', collection_date: '2026-06-01' }])[0].change, undefined);

// 8. Too few cycles → missing, no regularity verdict
p = buildEvidenceProfile({ periods: starts(['2026-10-01','2026-11-01']), today: '2026-11-20' });
assert.ok(p.missing.some((m) => m.id === 'missing.cycles')); assert.equal(p.confidence, 'insufficient');
assert.equal(cycleStats(starts(['2026-01-01','2026-01-01'])).n_intervals, 0, 'duplicate dates ignored');
// 9. No diagnosis language anywhere
const all = JSON.stringify(buildEvidenceProfile({ periods: starts(['2025-12-01','2026-02-20','2026-06-10','2026-08-01','2026-10-15']), logs, observations: obs, today: '2026-12-01' }));
assert.ok(!/you have pcos|diagnosed with|probability|\d+% (chance|likely)/i.test(all));
console.log('PASS cycle-intelligence: 9 scenarios');
// 10. Database status vocabulary (below/within/above) is understood
{ const q = buildEvidenceProfile({ periods: [], observations: [{ test_code: 'testosterone_total', test_name: 'Testosterone', value_text: '0.9', unit: 'ng/mL', range_status: 'above', collection_date: '2026-10-01' }], today: '2026-12-01' });
  assert.ok(q.items.some((i) => i.id === 'lab.androgen_high'), 'above → high'); console.log('PASS status vocabulary'); }
// 11. Visit summary section: personalised questions first, generic fill to 5, serialisable
{ const { summarizeForVisit } = await import('../core/cycle-intelligence.js');
  const ev = buildEvidenceProfile({ periods: starts(['2025-12-01','2026-02-20','2026-06-10','2026-08-01','2026-10-15']), logs, observations: [{ test_code: 'tsh', test_name: 'TSH', value_numeric: 3.0, unit: 'mIU/L', range_status: 'within', collection_date: '2026-03-01' }, { test_code: 'tsh', test_name: 'TSH', value_numeric: 5.2, unit: 'mIU/L', range_status: 'above', collection_date: '2026-10-01' }], today: '2026-12-01' });
  const g = [['Generic A?', 'ক?'], ['Generic B?', 'খ?'], ['Generic C?', 'গ?'], ['Generic D?', 'ঘ?'], ['Generic E?', 'ঙ?']];
  const v = summarizeForVisit(ev, g);
  assert.equal(v.questions.length, 5); assert.notEqual(v.questions[0][0], 'Generic A?');
  assert.ok(v.items.every((i) => i.level !== 'info')); assert.equal(v.trends[0].crossed, true);
  assert.deepEqual(JSON.parse(JSON.stringify(v)), v); console.log('PASS visit evidence section'); }
