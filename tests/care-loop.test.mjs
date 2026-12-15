import assert from 'node:assert/strict';
import { weeklySummary, hasCheckIn } from '../core/care-loop.js';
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
// 6. Empty/weight-only rows are not daily check-ins; genuine zero measurements are.
assert.equal(hasCheckIn({log_date:day(0),weight_kg:62,symptoms:[]}),false);
assert.equal(hasCheckIn({sleep_hours:0}),true);
assert.equal(hasCheckIn({water_glasses:0}),true);
assert.equal(hasCheckIn({notes:'  '}),false);
w=weeklySummary({logs:[{log_date:day(0),water_glasses:0,sleep_hours:0},{log_date:day(1),water_glasses:4,sleep_hours:8},{log_date:day(2),water_glasses:null,sleep_hours:null,weight_kg:62}],checks:[],meds:[],medChecks:[],today:day(0)});
assert.equal(w.current.checkin_days,2);assert.equal(w.current.water_avg,2);assert.equal(w.current.sleep_avg,4);
assert.equal(w.current.sleep_days,2);assert.equal(w.current.checkin_timeline.length,7);assert.equal(w.current.checkin_timeline.filter(d=>d.logged).length,2);
assert.equal(w.current.task_rate,null);
assert.equal(w.changes.tasks_done,0);

// 7. Archived reminder stops counting on its Bangladesh-local archive date.
w=weeklySummary({logs:[],checks:[],meds:[{...med,archived_at:day(2)+'T20:00:00Z'}],medChecks:[],today:day(0)});
assert.equal(w.current.meds.scheduled,5); // archive local date is day(1), days 6–2 counted

// 8. Safety-related priorities are sorted before the cap; a low-priority item cannot hide one.
w=weeklySummary({logs:[0,1,2].map(i=>({log_date:day(i),mood:'low',flow:i<2?'heavy':'none',sleep_hours:5})),checks:[],meds:[med],medChecks:[],today:day(0),evidence:{items:[{id:'cycle.late'}],discuss:[{}]}});
assert.deepEqual(w.focus.map(f=>f.id),['heavy_flow','mood','late_period']);

// 9. Actual task counts are comparable; don't treat an unlogged task as a failed task.
w=weeklySummary({logs:[],checks:[{log_date:day(0),task_code:'cycle_log',completed:true},{log_date:day(1),task_code:'sleep_routine',completed:false},{log_date:day(7),task_code:'cycle_log',completed:true}],meds:[],medChecks:[],today:day(0)});
assert.equal(w.current.tasks_done,1);assert.equal(w.current.task_rate,50);assert.equal(w.changes.tasks_done,0);
assert.ok(!w.focus.some(f=>f.id==='smaller_plan'));
console.log('PASS care-loop: 9 scenarios');
