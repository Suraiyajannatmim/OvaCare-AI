const DAY = 86400000;
const offset = 21600000;
export const reminderId = id => Number.isInteger(id) && id >= 391700 && id < 391760;

export function schedulePlan(tasks, medications, { wellness = false, weekly = false, language = 'en' } = {}, now = Date.now()) {
  const day = new Date(now + offset).toISOString().slice(0, 10);
  const start = Date.parse(day + 'T00:00:00+06:00');
  const future = new Set();
  const weeklyTimes = new Set();
  for (const task of tasks) {
    if (task.status !== 'planned') continue;
    const due = Date.parse(task.due_at);
    const lead = due - Math.max(0, Number(task.remind_before_minutes) || 0) * 60000;
    const at = lead > now ? lead : due;
    if (at > now && at < start + 30 * DAY) future.add(at);
  }
  for (let index = 0; index < 14; index++) {
    const dayStart = start + index * DAY;
    const date = new Date(dayStart + offset).toISOString().slice(0, 10);
    const wellnessTime = dayStart + 20 * 3600000;
    if (wellness && wellnessTime > now) future.add(wellnessTime);
    // Weekly summary: Sundays 19:30 Bangladesh time. Lock-screen text stays generic (no health details).
    const weeklyTime = dayStart + 19.5 * 3600000;
    if (weekly && new Date(dayStart + offset).getUTCDay() === 0 && weeklyTime > now) { future.add(weeklyTime); weeklyTimes.add(weeklyTime); }
    for (const med of medications) {
      const time = String(med.reminder_time ?? '').slice(0, 5);
      if (med.archived_at || !med.starts_on || med.starts_on > date ||
          (med.ends_on && med.ends_on < date) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) continue;
      const at = Date.parse(date + 'T' + time + ':00+06:00');
      if (at > now) future.add(at);
    }
  }
  return [...future].sort((a,b) => a-b).slice(0,56).map((at,index) => ({
    id: 391700 + index, title: 'OvaCare',
    body: weeklyTimes.has(at)
      ? (language === 'bn' ? 'আপনার সাপ্তাহিক সারাংশ প্রস্তুত। দেখতে অ্যাপ খুলুন।' : 'Your weekly summary is ready. Open the app to view it.')
      : (language === 'bn' ? 'আপনার যত্নের একটি রিমাইন্ডার আছে। বিস্তারিত দেখতে অ্যাপ খুলুন।' : 'You have a care reminder. Open the app to view it.'),
    channelId: 'ovacare-care', schedule: { at: new Date(at) },
  }));
}
