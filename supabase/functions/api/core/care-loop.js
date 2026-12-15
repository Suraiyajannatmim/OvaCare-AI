// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.
// OvaCare AI — continuous care loop: weekly summary, reminder adherence and adaptive focus.
// Deterministic. Every adaptation states the data and the rule that produced it. It never changes a
// medicine, dose or prescribed treatment; adherence support is about routines and reminders only.

export const CARE_LOOP_VERSION = 'care-loop-2026-12-16.1';

const DAY = 86400000;
const dn = (d) => Math.floor(Date.parse(String(d).slice(0, 10) + 'T00:00:00Z') / DAY);
const iso = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const T = (en, bn) => ({ en, bn });
const MOOD = { low: 1, uneasy: 2, okay: 3, good: 4, great: 5 };
const r1 = (x) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 10) / 10);
const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const numeric = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
/** A saved daily health entry, not merely a row created for another feature. Zero is valid. */
export function hasCheckIn(row) {
  return !!row && (['mood', 'flow'].some(k => !!row[k]) ||
    ['energy', 'sleep_hours', 'water_glasses'].some(k => numeric(row[k])) ||
    !!row.symptoms?.length || !!String(row.notes ?? '').trim());
}

function windowStats(logs, checks, meds, medChecks, from, to) {
  const inW = (d) => d && dn(d) >= from && dn(d) <= to;
  const L = (logs || []).filter((l) => inW(l.log_date));
  const moods = L.map((l) => MOOD[l.mood]).filter(Boolean);
  const num = (k) => L.filter(l => numeric(l[k])).map(l => Number(l[k])).filter(x => x >= 0);
  const checkinDates = new Set(L.filter(hasCheckIn).map(l => l.log_date));
  const symptoms = new Map();
  for (const l of L) for (const s of new Set(l.symptoms || [])) symptoms.set(s, (symptoms.get(s) || 0) + 1);
  const C = (checks || []).filter((c) => inW(c.log_date));
  // Scheduled doses: each active reminder on each day of the window up to `to`.
  let scheduled = 0, taken = 0, skipped = 0;
  const perMed = [];
  for (const m of meds || []) {
    if (m.archived_at && dn(m.archived_at) < from) continue;
    const archived = m.archived_at ? Math.floor((Date.parse(m.archived_at) + 21600000) / DAY) : Infinity;
    const start = Math.max(from, dn(m.starts_on)), end = Math.min(to, m.ends_on ? dn(m.ends_on) : to, archived - 1);
    if (end < start) continue;
    let s = 0, t = 0, k = 0;
    for (let d = start; d <= end; d++) {
      s++;
      const c = (medChecks || []).find((x) => x.reminder_id === m.id && dn(x.log_date) === d);
      if (c?.status === 'taken') t++; else if (c?.status === 'skipped') k++;
    }
    scheduled += s; taken += t; skipped += k;
    perMed.push({ name: m.medication_name, scheduled: s, taken: t, skipped: k, not_recorded: s - t - k, adherence: s ? Math.round((100 * t) / s) : null });
  }
  return {
    checkin_days: checkinDates.size,
    checkin_timeline: Array.from({length: to - from + 1}, (_, n) => ({date: iso(from + n), logged: checkinDates.has(iso(from + n))})),
    mood_avg: r1(avg(moods)), mood_days: moods.length, low_mood_days: L.filter((l) => l.mood === 'low' || l.mood === 'uneasy').length,
    sleep_avg: r1(avg(num('sleep_hours'))), sleep_days: num('sleep_hours').length,
    water_avg: r1(avg(num('water_glasses'))), activity_total: num('activity_minutes').reduce((s, x) => s + x, 0),
    energy_avg: r1(avg(num('energy'))),
    heavy_days: L.filter((l) => l.flow === 'heavy').length, bleeding_days: L.filter((l) => ['light', 'medium', 'heavy'].includes(l.flow)).length,
    symptoms: [...symptoms].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, 5).map(([name, days]) => ({ name, days })),
    tasks_done: C.filter((c) => c.completed === true).length, tasks_recorded: C.length,
    meds: { scheduled, taken, skipped, not_recorded: scheduled - taken - skipped, adherence: scheduled ? Math.round((100 * taken) / scheduled) : null, per_med: perMed },
  };
}

/**
 * Weekly summary (last 7 days including today) compared with the 7 days before, plus adaptive focus.
 * @param {object} i {logs, checks, meds, medChecks, today, evidence?}
 */
export function weeklySummary(i) {
  const t = dn(i.today);
  const cur = windowStats(i.logs, i.checks, i.meds, i.medChecks, t - 6, t);
  const prev = windowStats(i.logs, i.checks, i.meds, i.medChecks, t - 13, t - 7);
  // Plans change each day; only compare actual completed task counts, not an invented fixed target.
  cur.task_rate = cur.tasks_recorded ? Math.round(100 * cur.tasks_done / cur.tasks_recorded) : null;
  prev.task_rate = prev.tasks_recorded ? Math.round(100 * prev.tasks_done / prev.tasks_recorded) : null;
  const delta = (a, b) => (a == null || b == null ? null : r1(a - b));
  const changes = {
    checkin_days: cur.checkin_days - prev.checkin_days,
    mood_avg: delta(cur.mood_avg, prev.mood_avg),
    sleep_avg: delta(cur.sleep_avg, prev.sleep_avg),
    adherence: delta(cur.meds.adherence, prev.meds.adherence),
    tasks_done: cur.tasks_done - prev.tasks_done,
    task_rate: delta(cur.task_rate, prev.task_rate),
  };

  const highlights = [];
  if (cur.checkin_days >= 5) highlights.push(T(`You checked in on ${cur.checkin_days} of 7 days.`, `৭ দিনের মধ্যে ${cur.checkin_days} দিন তথ্য দিয়েছেন।`));
  if (changes.mood_avg != null && changes.mood_avg >= 0.5) highlights.push(T('Your average mood was higher than last week.', 'গত সপ্তাহের চেয়ে গড় মেজাজ ভালো ছিল।'));
  if (cur.meds.adherence != null && cur.meds.adherence >= 90) highlights.push(T(`${cur.meds.adherence}% of scheduled medicine reminders were marked taken.`, `নির্ধারিত ওষুধের ${cur.meds.adherence}% "নেওয়া হয়েছে" চিহ্নিত।`));
  if (cur.activity_total >= 150) highlights.push(T(`${cur.activity_total} minutes of activity logged — WHO suggests 150–300 a week for adults.`, `${cur.activity_total} মিনিট সক্রিয়তা — WHO প্রাপ্তবয়স্কদের সপ্তাহে ১৫০–৩০০ মিনিট বলে।`));

  // Adaptive focus: at most 3, ordered by priority. Each item carries `why` (data + rule).
  const candidates = [];
  const add = (f) => { if (!candidates.some((x) => x.id === f.id)) candidates.push(f); };
  if (cur.heavy_days >= 2) add({ id: 'heavy_flow', priority: 1, title: T('Watch your bleeding', 'রক্তপাতের দিকে নজর রাখুন'),
    action: T('Note how often you change pads. Soaking a pad every hour, large clots, dizziness or fainting need urgent care (999). Ask your clinician about a haemoglobin test.', 'কতবার প্যাড বদলাচ্ছেন লিখুন। প্রতি ঘণ্টায় প্যাড ভিজে যাওয়া, বড় চাকা, মাথা ঘোরা বা অজ্ঞান হলে জরুরি চিকিৎসা নিন (৯৯৯)। হিমোগ্লোবিন পরীক্ষার কথা চিকিৎসককে জিজ্ঞেস করুন।'),
    why: `heavy flow on ${cur.heavy_days} day(s) this week` });
  if (cur.low_mood_days >= 3) add({ id: 'mood', priority: 1, title: T('Make room for support', 'সহায়তার জন্য সময় রাখুন'),
    action: T('Low or uneasy mood on several days. Plan one small enjoyable activity and talk to someone you trust. If you ever think about harming yourself, call 999.', 'কয়েক দিন মন খারাপ ছিল। একটি ছোট ভালো লাগার কাজ পরিকল্পনা করুন এবং বিশ্বস্ত কারও সঙ্গে কথা বলুন। নিজের ক্ষতির চিন্তা এলে ৯৯৯-এ কল করুন।'),
    why: `low/uneasy mood on ${cur.low_mood_days} of ${cur.checkin_days} check-in days` });
  if (cur.meds.scheduled >= 3 && cur.meds.adherence != null && cur.meds.adherence < 80) {
    const worst = cur.meds.per_med.filter((m) => m.scheduled >= 3).sort((a, b) => (a.adherence ?? 101) - (b.adherence ?? 101))[0];
    add({ id: 'adherence', priority: 2, title: T('Make your medicine routine easier', 'ওষুধের রুটিন সহজ করুন'),
      action: T(`Only ${cur.meds.adherence}% of reminders were marked taken${worst ? ` (lowest: ${worst.name}, ${worst.adherence}%)` : ''}. Check that your reminder matches your prescribed timing, and mark doses as you take them. If doses are hard to keep, ask your doctor or pharmacist — do not change the dose yourself.`, `মাত্র ${cur.meds.adherence}% রিমাইন্ডার "নেওয়া হয়েছে" চিহ্নিত। রিমাইন্ডারের সময় চিকিৎসকের নির্দেশের সঙ্গে মিলিয়ে নিন। নিয়মিত নেওয়া কঠিন হলে চিকিৎসক বা ফার্মাসিস্টকে জিজ্ঞেস করুন — নিজে ডোজ বদলাবেন না।`),
      why: `${cur.meds.taken}/${cur.meds.scheduled} scheduled reminders marked taken` });
  }
  if (cur.sleep_days >= 3 && cur.sleep_avg != null && cur.sleep_avg < 6.5) add({ id: 'sleep', priority: 2, title: T('Protect your sleep', 'ঘুমকে গুরুত্ব দিন'),
    action: T(`Average ${cur.sleep_avg} h on logged nights. Try a fixed wind-down time and screens off 30 minutes before bed.`, `লেখা রাতে গড়ে ${cur.sleep_avg} ঘণ্টা ঘুম। নির্দিষ্ট সময়ে ঘুমের প্রস্তুতি নিন, ঘুমের ৩০ মিনিট আগে স্ক্রিন বন্ধ রাখুন।`),
    why: `sleep average ${cur.sleep_avg} h over ${cur.sleep_days} nights (<6.5 h rule)` });
  const ev = i.evidence;
  if (ev?.items?.some((x) => x.id === 'cycle.late')) add({ id: 'late_period', priority: 1, title: T('Your period is later than usual', 'মাসিক স্বাভাবিকের চেয়ে দেরি'),
    action: T('If pregnancy is possible, take a pregnancy test. Pain or bleeding with a possible pregnancy needs urgent care.', 'গর্ভধারণের সম্ভাবনা থাকলে প্রেগন্যান্সি টেস্ট করুন। সম্ভাব্য গর্ভাবস্থায় ব্যথা বা রক্তপাত হলে জরুরি চিকিৎসা নিন।'),
    why: 'evidence profile: cycle.late' });
  if (ev?.discuss?.length) add({ id: 'clinician', priority: 3, title: T('Prepare for your next visit', 'পরের ভিজিটের প্রস্তুতি নিন'),
    action: T(`${ev.discuss.length} question(s) from your evidence profile are ready. Add them to a Doctor Visit Summary before your appointment.`, `এভিডেন্স প্রোফাইল থেকে ${ev.discuss.length}টি প্রশ্ন প্রস্তুত। অ্যাপয়েন্টমেন্টের আগে ভিজিট সারাংশে যোগ করুন।`),
    why: `evidence profile: ${ev.discuss.length} discuss item(s)` });
  if (cur.checkin_days < 3) add({ id: 'checkins', priority: 3, title: T('Check in on 4 days this week', 'এ সপ্তাহে ৪ দিন তথ্য দিন'),
    action: T('A 30-second daily check-in (mood, bleeding, symptoms) makes your summaries and evidence profile more reliable.', '৩০ সেকেন্ডের দৈনিক তথ্য (মেজাজ, রক্তপাত, উপসর্গ) সারাংশ ও প্রোফাইলকে বেশি নির্ভরযোগ্য করে।'),
    why: `${cur.checkin_days} check-in day(s) this week (<3 rule)` });
  if (cur.task_rate != null && cur.task_rate < 40 && cur.tasks_recorded >= 3) add({ id: 'smaller_plan', priority: 3, title: T('A lighter plan this week', 'এ সপ্তাহে হালকা পরিকল্পনা'),
    action: T('Start with your check-in and one manageable meal or movement task. The other tasks can wait.', 'তথ্য দেওয়া এবং একটি সহজ খাবার বা হাঁটার কাজ দিয়ে শুরু করুন। বাকি কাজ পরে করা যায়।'),
    why: `${cur.tasks_done} of ${cur.tasks_recorded} recorded task entries marked complete` });
  const focus = candidates.sort((a, b) => a.priority - b.priority).slice(0, 3);

  // Plan adaptation flags consumed by the daily plan.
  const adapt = {
    light_plan: focus.some((f) => f.id === 'smaller_plan'),
    rest_bias: cur.heavy_days >= 2 || cur.low_mood_days >= 3 || (cur.energy_avg != null && cur.energy_avg <= 2),
    add_sleep_task: focus.some((f) => f.id === 'sleep'),
    add_med_routine_task: focus.some((f) => f.id === 'adherence'),
    add_visit_prep_task: focus.some((f) => f.id === 'clinician'),
  };

  return { version: CARE_LOOP_VERSION, from: iso(t - 6), to: i.today, current: cur, previous: prev, changes, highlights, focus, adapt,
    disclaimer: T('Summary of your own check-ins. Suggestions are general wellbeing steps, not medical advice, and never change a prescribed treatment.', 'আপনার নিজের তথ্যের সারাংশ। পরামর্শগুলো সাধারণ সুস্থতার পদক্ষেপ, চিকিৎসা পরামর্শ নয়, এবং কোনো নির্ধারিত চিকিৎসা বদলায় না।') };
}
