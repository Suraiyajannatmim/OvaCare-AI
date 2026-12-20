import assert from 'node:assert/strict';
import { cycleOutlook, regularity, cycleGaps } from '../core/cycle-view.js';
const add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

assert.equal(cycleOutlook([], '2026-12-20').kind, 'none');
assert.equal(cycleOutlook(['2026-12-01'], '2026-12-20').kind, 'insufficient');
assert.equal(cycleOutlook(['2026-11-01', '2026-12-01'], '2026-12-20').kind, 'insufficient');
assert.equal(cycleOutlook(['2026-12-01'], '2026-12-20').cycleDay, 20);
// Future start dates are ignored.
assert.equal(cycleOutlook(['2026-12-25'], '2026-12-20').kind, 'none');

// Regular 28±1-day history → single estimate with a stated window.
const regular = ['2026-08-01', '2026-08-29', '2026-09-27', '2026-10-24', '2026-11-21'];
const r = cycleOutlook(regular, '2026-12-01');
assert.equal(r.kind, 'estimate'); assert.equal(r.date, add('2026-11-21', 28)); assert.ok(r.from <= r.date && r.date <= r.to);
assert.match(r.detail, /not a fertility or contraception prediction/i);
assert.equal(regularity(cycleGaps(regular)).level, 'regular');

// PCOS-like irregular history → a range only, never one date.
const irregular = ['2026-01-24', '2026-03-16', '2026-05-08', '2026-08-14', '2026-10-04', '2026-12-08'];
const w = cycleOutlook(irregular, '2026-12-20');
assert.equal(w.kind, 'window'); assert.equal(w.date, undefined); assert.equal(w.from, add('2026-12-08', 51)); assert.equal(w.to, add('2026-12-08', 98));
const reg = regularity(cycleGaps(irregular)); assert.equal(reg.level, 'irregular'); assert.equal(reg.long90, true); assert.match(reg.detail, /longer than 90 days/);

// Past the longest recorded cycle → overdue, with a >90 day prompt.
const o = cycleOutlook(irregular, add('2026-12-08', 120));
assert.equal(o.kind, 'overdue'); assert.match(o.detail, /90 days/);
// Estimate passed but still inside the recorded range.
const p = cycleOutlook(regular, add('2026-11-21', 29));
assert.equal(p.kind, 'passed');
// Duplicate starts do not create zero-day cycles.
assert.deepEqual(cycleGaps(['2026-01-01', '2026-01-01', '2026-01-29']), [28]);
const bn = cycleOutlook(irregular, '2026-12-20', (d) => d, 'bn'); assert.equal(bn.kind, 'window'); assert.match(bn.short, /থেকে/); assert.equal(bn.from, w.from);
console.log('PASS cycle-view: no-data, insufficient, regular estimate window, irregular range-only, overdue, passed, duplicates, future dates.');
