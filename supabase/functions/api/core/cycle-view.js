// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.
// OvaCare AI — honest cycle outlook for the tracker screen.
// Pure and deterministic. Works from confirmed period start dates only.
// It never produces a single "next period" date for irregular histories, never gives fertile-window
// or contraception guidance, and always states what the estimate is based on.
import { cycleEstimate } from './evidence-reliability.js';

export const CYCLE_VIEW_VERSION = 'cycle-view-2026-12-20.1';
const DAY = 86400000;
const num = (d) => Date.parse(d + 'T00:00:00Z') / DAY;
const iso = (n) => new Date(n * DAY).toISOString().slice(0, 10);

export function cycleGaps(starts) {
  const s = [...new Set(starts)].sort();
  return s.slice(1).map((d, i) => num(d) - num(s[i]));
}

/** Regularity of recorded cycles, using the common 21–35 day reference and the spread between cycles. */
export function regularity(gaps) {
  const g = gaps.slice(-6);
  if (g.length < 2) return { level: 'unknown', label: 'Not enough history', detail: 'Log at least three period start dates to see a pattern.' };
  const min = Math.min(...g), max = Math.max(...g), spread = max - min;
  const outside = g.filter((x) => x < 21 || x > 35).length, long90 = g.some((x) => x > 90);
  if (!outside && spread <= 7) return { level: 'regular', label: 'Fairly regular', detail: `Your last ${g.length} recorded cycles were ${min}–${max} days long.`, min, max, spread };
  return {
    level: 'irregular', label: 'Irregular pattern', min, max, spread, long90,
    detail: `Your last ${g.length} recorded cycles ranged from ${min} to ${max} days` + (outside ? `; ${outside} fell outside the usual 21–35 day range` : '') + '.' + (long90 ? ' At least one gap was longer than 90 days.' : ''),
  };
}

/**
 * Outlook for the next period.
 * kind: 'none' (no data) | 'insufficient' | 'estimate' (consistent cycles) | 'window' (irregular: range only)
 *       | 'overdue' (longer than any recorded cycle) | 'passed' (estimate passed, still within range)
 */
export function cycleOutlook(starts, today, fmt = (d) => d, lang = 'en') {
  const out = cycleOutlookEn(starts, today, fmt);
  return lang === 'bn' ? { ...out, ...bangla(out, fmt) } : out;
}

const BN = (n) => String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
function bangla(o, fmt) {
  const mx = o.gaps?.length ? Math.max(...o.gaps) : null, mn = o.gaps?.length ? Math.min(...o.gaps) : null;
  switch (o.kind) {
    case 'none': return { headline: 'শুরু করতে মাসিক লগ করুন', short: 'শেষ মাসিকের প্রথম দিনটি যোগ করুন।', detail: 'শেষ মাসিকের প্রথম দিনটি যোগ করুন। আগের মাসিকও যোগ করতে পারেন।' };
    case 'insufficient': return { headline: 'অনুমানের জন্য যথেষ্ট তথ্য নেই', short: 'অনুমান দেখতে আরও আগের মাসিকের তারিখ যোগ করুন।', detail: 'পরবর্তী মাসিক কবে হতে পারে তা দেখতে অন্তত তিনটি মাসিক শুরুর তারিখ যোগ করুন (আগের মাসিকও গণ্য হবে)।' };
    case 'overdue': return { headline: `দিন ${BN(o.cycleDay)} — আপনার নথিভুক্ত সবচেয়ে দীর্ঘ চক্রের চেয়েও বেশি`, short: `আপনার সবচেয়ে দীর্ঘ নথিভুক্ত চক্র ছিল ${BN(mx)} দিন।`, detail: `আপনার সবচেয়ে দীর্ঘ নথিভুক্ত চক্র ছিল ${BN(mx)} দিন।` + (o.cycleDay > 90 ? ' ৯০ দিনের বেশি মাসিক না হলে চিকিৎসকের সঙ্গে কথা বলুন।' : ' গর্ভধারণের সম্ভাবনা থাকলে বাড়িতে প্রেগন্যান্সি টেস্ট করা যেতে পারে।') };
    case 'passed': return { headline: 'আনুমানিক তারিখ পেরিয়ে গেছে', short: `${fmt(o.to)}-এর মধ্যে হতে পারে।`, detail: `আপনার নথিভুক্ত চক্র অনুযায়ী ${fmt(o.to)}-এর মধ্যে হতে পারে। শুরু হলে লগ করুন।` };
    case 'estimate': return { headline: `পরবর্তী মাসিক আনুমানিক ${fmt(o.date)}`, short: `সম্ভবত ${fmt(o.from)} – ${fmt(o.to)}। অনুমান মাত্র, জন্মনিয়ন্ত্রণের জন্য নয়।`, detail: `আনুমানিক ${fmt(o.date)}, সম্ভবত ${fmt(o.from)} থেকে ${fmt(o.to)}-এর মধ্যে — আপনার শেষ ${BN(o.gaps.length)}টি নথিভুক্ত চক্রের ভিত্তিতে। এটি অনুমান, উর্বরতা বা জন্মনিয়ন্ত্রণের পূর্বাভাস নয়।` };
    case 'window': return { headline: 'আপনার চক্র অনিয়মিত', short: `পরবর্তী মাসিক ${fmt(o.from)} থেকে ${fmt(o.to)}-এর মধ্যে শুরু হতে পারে।`, detail: `আপনার সবচেয়ে ছোট (${BN(mn)} দিন) ও সবচেয়ে বড় (${BN(mx)} দিন) নথিভুক্ত চক্রের ভিত্তিতে পরবর্তী মাসিক ${fmt(o.from)} থেকে ${fmt(o.to)}-এর মধ্যে শুরু হতে পারে। একটি নির্দিষ্ট তারিখ নির্ভরযোগ্য হবে না। এটি উর্বরতা বা জন্মনিয়ন্ত্রণের পূর্বাভাস নয়।` };
    default: return {};
  }
}

function cycleOutlookEn(starts, today, fmt) {
  const s = [...new Set(starts)].filter((d) => d <= today).sort();
  if (!s.length) return { kind: 'none', headline: 'Log your period to start', short: 'Add the first day of your last period to begin.', detail: 'Add the first day of your last period. You can add earlier periods too.' };
  const last = s.at(-1), cycleDay = num(today) - num(last) + 1, gaps = cycleGaps(s).slice(-6);
  const base = { last, cycleDay, gaps };
  if (gaps.length < 2) return { ...base, kind: 'insufficient', headline: 'Not enough history to estimate', short: `Add ${3 - s.length} more period date${3 - s.length === 1 ? '' : 's'} to see an estimate.`, detail: `Log ${3 - s.length} more period start date${3 - s.length === 1 ? '' : 's'} (past periods count) to see when your next period may come.` };
  const min = Math.min(...gaps), max = Math.max(...gaps), model = cycleEstimate(gaps);
  const from = iso(num(last) + min), to = iso(num(last) + max);
  if (today > to) return { ...base, kind: 'overdue', from, to, headline: `Day ${cycleDay} — longer than any cycle you have recorded`, short: `Your longest recorded cycle was ${max} days.`, detail: `Your longest recorded cycle was ${max} days.` + (cycleDay > 90 ? ' No period for more than 90 days is worth discussing with a doctor.' : ' If there is any chance of pregnancy, a home pregnancy test can help.') };
  if (model.estimate !== null) {
    const date = iso(num(last) + model.estimate);
    if (date < today) return { ...base, kind: 'passed', date, from, to, headline: 'Your estimated date has passed', short: `It may still come by ${fmt(to)}.`, detail: `Based on your recorded cycles it may still come by ${fmt(to)}. Log it when it starts.` };
    return { ...base, kind: 'estimate', date, from, to, headline: `Next period around ${fmt(date)}`, short: `Likely ${fmt(from)} – ${fmt(to)}. An estimate, not for contraception.`, detail: `Around ${fmt(date)}, likely between ${fmt(from)} and ${fmt(to)}, based on your last ${gaps.length} recorded cycles. An estimate, not a fertility or contraception prediction.` };
  }
  return { ...base, kind: 'window', from, to, headline: 'Your cycles vary', short: `Next period could start between ${fmt(from)} and ${fmt(to)}.`, detail: `Based on your shortest (${min} days) and longest (${max} days) recorded cycles, your next period could start between ${fmt(from)} and ${fmt(to)}. A single date would not be reliable. Not a fertility or contraception prediction.` };
}
