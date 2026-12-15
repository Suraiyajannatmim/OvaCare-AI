import assert from 'node:assert/strict';
import { weeklySummary } from '../core/care-loop.js';
const day = (n) => new Date(Date.parse('2026-12-14') - n * 86400000).toISOString().slice(0, 10);
const med = { id: 'm1', medication_name: 'Synthetic tablet', starts_on: day(30), ends_on: null, archived_at: null };

// 1. Good week vs weaker previous week
let logs = [...Array(7)].map((_, i) => ({ log_date: day(i), mood: 'good', sleep_hours: 7.5, activity_minutes: 30, symptoms: i < 2 ? ['Cramps'] : [] }))
  .concat([...Array(3)].map((_, i) => ({ log_date: day(7 + i), mood: 'okay', sleep_hours: 6 })));
let medChecks = [...Array(7)].map((_, i) => ({ reminder_id: 'm1', log_date: day(i), status: 'taken' }));
let w = weeklySummary({ logs, checks: [], meds: [med], medChecks, today: day(0) });
assert.equal(w.current.checkin_days, 7); assert.equal(w.current.meds.adherence, 100); assert.equal(w.current.activity_total, 210);
assert.equal(w.changes.checkin_days, 4); assert.equal(w.changes.mood_avg, 1);
assert.ok(w.highlights.length >= 3); assert.equal(w.current.symptoms[0].name, 'Cramps');
assert.ok(!w.focus.some((f) => f.id === 'adherence'));

// 2. Struggling week: low mood, heavy flow, poor adherence, short sleep → prioritised focus (max 3)
logs = [...Array(5)].map((_, i) => ({ log_date: day(i), mood: i < 3 ? 'low' : 'okay', sleep_hours: 5, flow: i < 2 ? 'heavy' : 'none' }));
medChecks = [{ reminder_id: 'm1', log_date: day(0), status: 'taken' }, { reminder_id: 'm1', log_date: day(1), status: 'skipped' }];
w = weeklySummary({ logs, checks: [{ log_date: day(0), task_code: 'x', completed: true }], meds: [med], medChecks, today: day(0) });
assert.equal(w.current.meds.adherence, 14); assert.equal(w.current.meds.not_recorded, 5);
assert.equal(w.focus.length, 3); assert.deepEqual(w.focus.slice(0, 2).map((f) => f.priority), [1, 1]);
assert.ok(w.focus.every((f) => f.why && f.action.en && f.action.bn));
assert.ok(w.adapt.rest_bias);
const adh = weeklySummary({ logs: logs.map((l) => ({ ...l, mood: 'okay', flow: 'none' })), checks: [], meds: [med], medChecks, today: day(0) }).focus.find((f) => f.id === 'adherence');
assert.ok(adh && /do not change the dose/i.test(adh.action.en), 'adherence focus never changes dosing');

// 3. Medication started mid-week only counts scheduled days
w = weeklySummary({ logs: [], checks: [], meds: [{ ...med, starts_on: day(2) }], medChecks: [{ reminder_id: 'm1', log_date: day(0), status: 'taken' }], today: day(0) });
assert.equal(w.current.meds.scheduled, 3); assert.equal(w.current.meds.taken, 1);

// 4. Empty data → check-in focus, no crash, no adherence
w = weeklySummary({ logs: [], checks: [], meds: [], medChecks: [], today: day(0) });
assert.equal(w.current.meds.adherence, null); assert.ok(w.focus.some((f) => f.id === 'checkins'));

// 5. Evidence-driven focus (late period first)
w = weeklySummary({ logs: [], checks: [], meds: [], medChecks: [], today: day(0), evidence: { items: [{ id: 'cycle.late' }], discuss: [{}, {}] } });
assert.equal(w.focus[0].id, 'late_period'); assert.ok(w.focus.some((f) => f.id === 'clinician'));
console.log('PASS care-loop: 5 scenarios');
