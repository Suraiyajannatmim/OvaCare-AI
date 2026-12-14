// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.
// OvaCare AI — PCOS Evidence Intelligence engine.
// Deterministic, explainable, cited. Combines logged periods, daily symptom logs and
// patient-VERIFIED lab observations into observations a user can take to a clinician.
//
// It never diagnoses PCOS or any condition, never estimates a probability and never suggests
// treatment. Every observation says which data it used, which rule fired and which source the
// rule comes from. Thresholds are copied from the cited sources; nothing is model-generated.

export const ENGINE_VERSION = 'pcos-evidence-2026-12-14.1';

export const SOURCES = {
  pcos2023: {
    title: 'Teede HJ et al. Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of PCOS. Hum Reprod 2023;38(9):1655–1679',
    url: 'https://doi.org/10.1093/humrep/dead156',
  },
  pcos2023alg: {
    title: '2023 International PCOS Guideline — Algorithm 1: screening, diagnostic assessment, risk assessment and life stage (Monash/MCHRI)',
    url: 'https://mchri.org.au/wp-content/uploads/2023/10/Algorithm1-1.pdf',
  },
  figo2018: {
    title: 'Munro MG, Critchley HOD, Fraser IS. The two FIGO systems for normal and abnormal uterine bleeding symptoms: 2018 revisions. Int J Gynaecol Obstet 2018;143(3):393–408',
    url: 'https://doi.org/10.1002/ijgo.12666',
  },
  ada2026: {
    title: 'American Diabetes Association. 2. Diagnosis and Classification of Diabetes: Standards of Care in Diabetes—2026. Diabetes Care 2026;49(Suppl 1):S27–S49',
    url: 'https://doi.org/10.2337/dc26-S002',
  },
};

const DAY = 86400000;
const dn = (d) => Math.floor(Date.parse(String(d).slice(0, 10) + 'T00:00:00Z') / DAY);
const round1 = (x) => Math.round(x * 10) / 10;
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
function median(a) {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function sd(a) {
  if (a.length < 2) return null;
  const m = mean(a);
  return Math.sqrt(a.reduce((t, x) => t + (x - m) ** 2, 0) / (a.length - 1));
}

const T = (en, bn) => ({ en, bn });
const STATUS_EN = { low: 'below the printed range', high: 'above the printed range', in_range: 'within the printed range', unknown: 'unknown' };
const STATUS_BN = { low: 'সীমার নিচে', high: 'সীমার উপরে', in_range: 'সীমার মধ্যে', unknown: 'অজানা' };
const days = (n) => `${n} day${n === 1 ? '' : 's'}`;

/** Cycle statistics from confirmed period start dates. */
export function cycleStats(periods, today) {
  const starts = [...new Set((periods || []).map((p) => String(p.start_date || '').slice(0, 10)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))]
    .sort();
  const intervals = starts.slice(1).map((d, i) => ({ from: starts[i], to: d, days: dn(d) - dn(starts[i]) }))
    .filter((x) => x.days > 0 && x.days <= 400);
  const lengths = intervals.map((x) => x.days);
  const durations = (periods || []).filter((p) => p.start_date && p.end_date)
    .map((p) => dn(p.end_date) - dn(p.start_date) + 1).filter((d) => d > 0 && d < 30);
  const last = starts[starts.length - 1] || null;
  const daysSinceLast = last && today ? dn(today) - dn(last) : null;
  const spanDays = starts.length >= 2 ? dn(last) - dn(starts[0]) : 0;
  // Annualised count only when at least ~6 months are covered; otherwise unknown.
  const perYear = spanDays >= 180 ? round1(((starts.length - 1) / spanDays) * 365.25) : null;
  return {
    periods_logged: starts.length,
    intervals,
    n_intervals: lengths.length,
    mean: lengths.length ? round1(mean(lengths)) : null,
    median: median(lengths),
    sd: lengths.length >= 2 ? round1(sd(lengths)) : null,
    shortest: lengths.length ? Math.min(...lengths) : null,
    longest: lengths.length ? Math.max(...lengths) : null,
    variation: lengths.length >= 2 ? Math.max(...lengths) - Math.min(...lengths) : null,
    outside_21_35: lengths.filter((d) => d < 21 || d > 35).length,
    outside_24_38: lengths.filter((d) => d < 24 || d > 38).length,
    over_90: lengths.filter((d) => d > 90).length,
    period_length_mean: durations.length ? round1(mean(durations)) : null,
    prolonged_periods: durations.filter((d) => d > 8).length,
    last_start: last,
    days_since_last: daysSinceLast,
    span_days: spanDays,
    cycles_per_year: perYear,
  };
}

const SYMPTOM_GROUPS = {
  hirsutism: /unwanted hair|hair growth|facial hair|body hair|hirsut|chin hair|মুখে লোম|লোম/i,
  acne: /\bacne\b|pimple|ব্রণ/i,
  hair_thinning: /hair thinning|hair loss|thinning hair|scalp|চুল পড়া|চুল পাতলা/i,
  heavy_flow: /heavy|clot/i,
  pelvic_pain: /cramp|pelvic|lower belly|period pain/i,
};

/** Days on which each PCOS-relevant symptom group was logged. */
export function symptomSummary(logs, today, windowDays = 90) {
  const from = today ? dn(today) - windowDays + 1 : -Infinity;
  const inWin = (logs || []).filter((l) => l.log_date && dn(l.log_date) >= from && (!today || dn(l.log_date) <= dn(today)));
  const out = { window_days: windowDays, logged_days: inWin.length };
  for (const [k, re] of Object.entries(SYMPTOM_GROUPS)) {
    out[k] = inWin.filter((l) => (l.symptoms || []).some((s) => re.test(String(s))) || (k === 'heavy_flow' && l.flow === 'heavy')).length;
  }
  out.spotting_days = inWin.filter((l) => l.flow === 'spotting').length;
  return out;
}

const LAB_GROUPS = {
  androgen: ['testosterone_total', 'testosterone_free', 'dheas', 'shbg'],
  exclusion: ['tsh', 'prolactin', 'fsh', 'ohp17'],
  glycaemic: ['hba1c', 'glucose_fasting', 'glucose_2h'],
  lipid: ['cholesterol_total', 'ldl', 'hdl', 'triglycerides'],
  ovarian: ['amh'],
};

function num(o) {
  const v = o.value_numeric ?? o.value_num ?? o.value;
  const n = typeof v === 'number' ? v : parseFloat(String(o.value_text ?? v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** Latest and previous verified value per test, with direction and printed-range crossing. */
export function labTrends(observations) {
  const by = new Map();
  for (const o of observations || []) {
    if (!o.test_code || o.kind === 'finding') continue;
    const v = num(o);
    if (v === null) continue;
    (by.get(o.test_code) || by.set(o.test_code, []).get(o.test_code)).push({ ...o, v });
  }
  const out = [];
  for (const [code, rows] of by) {
    rows.sort((a, b) => String(b.collection_date || '').localeCompare(String(a.collection_date || '')));
    const [latest, prev] = rows;
    // Database values are below/within/above (+ unknown); accept high/low/in_range too.
    const MAP = { below: 'low', low: 'low', above: 'high', high: 'high', within: 'in_range', in_range: 'in_range', normal: 'in_range' };
    const status = (r) => MAP[String(r.range_status || '').toLowerCase()] || (r.ref_high != null && r.v > r.ref_high ? 'high' : r.ref_low != null && r.v < r.ref_low ? 'low' : r.ref_low != null || r.ref_high != null ? 'in_range' : 'unknown');
    const t = {
      test_code: code, test_name: latest.test_name || code, unit: latest.unit || '', n: rows.length,
      latest: { value: latest.v, date: latest.collection_date || null, status: status(latest), ref_low: latest.ref_low ?? null, ref_high: latest.ref_high ?? null },
      series: rows.slice().reverse().map((r) => ({ date: r.collection_date || null, value: r.v })),
    };
    if (prev && (prev.unit || '') === (latest.unit || '')) {
      const change = latest.v - prev.v;
      t.previous = { value: prev.v, date: prev.collection_date || null, status: status(prev) };
      t.change = round1(change);
      t.change_pct = prev.v ? round1((change / Math.abs(prev.v)) * 100) : null;
      t.direction = Math.abs(change) < 1e-9 ? 'same' : change > 0 ? 'up' : 'down';
      t.crossed_range = status(prev) !== status(latest) && status(prev) !== 'unknown' && status(latest) !== 'unknown';
    } else if (prev) {
      t.note = 'Previous result used a different unit, so no change is calculated.';
    }
    out.push(t);
  }
  return out.sort((a, b) => a.test_code.localeCompare(b.test_code));
}

/**
 * Build the evidence profile.
 * @param {object} input {periods, logs, observations, profile:{yearsSinceMenarche, pregnant, hormonalContraception, breastfeeding}, today}
 */
export function buildEvidenceProfile(input) {
  const today = input.today || new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
  const profile = input.profile || {};
  const cycle = cycleStats(input.periods, today);
  const sym = symptomSummary(input.logs, today, 90);
  const trends = labTrends(input.observations);
  const lab = Object.fromEntries(trends.map((t) => [t.test_code, t]));
  const items = [], discuss = [], missing = [];
  const add = (o) => items.push(o);

  // ---- context that makes cycle criteria not applicable ----
  const ctxBlock = profile.pregnant ? 'pregnancy' : profile.breastfeeding ? 'breastfeeding' : profile.hormonalContraception ? 'hormonal_contraception' : null;
  const ysm = profile.yearsSinceMenarche;
  const stage = ysm == null ? 'unknown' : ysm < 1 ? 'first_year' : ysm < 3 ? 'one_to_three' : 'adult';
  const hi = stage === 'one_to_three' ? 45 : 35; // guideline upper bound by years post-menarche

  if (ctxBlock) {
    add({ id: 'context.not_applicable', level: 'info', title: T('Cycle criteria paused for your current situation', 'আপনার বর্তমান অবস্থায় চক্রের মানদণ্ড প্রযোজ্য নয়'),
      detail: T('Pregnancy, breastfeeding and hormonal contraception change bleeding patterns, so OvaCare does not compare your cycles with PCOS cycle criteria right now.', 'গর্ভাবস্থা, বুকের দুধ খাওয়ানো বা হরমোনাল জন্মনিয়ন্ত্রণ মাসিকের ধরন বদলায়, তাই এখন PCOS-এর চক্রের মানদণ্ডের সঙ্গে তুলনা করা হচ্ছে না।'),
      why: 'profile.' + ctxBlock, sources: ['pcos2023alg'] });
  } else if (stage === 'first_year') {
    add({ id: 'context.first_year', level: 'info', title: T('Irregular cycles are expected in the first year', 'প্রথম বছরে অনিয়মিত মাসিক স্বাভাবিক'),
      detail: T('The guideline treats irregular cycles in the first year after the first period as part of normal puberty.', 'প্রথম মাসিকের পর প্রথম বছরে অনিয়মিত চক্রকে নির্দেশিকা স্বাভাবিক বয়ঃসন্ধির অংশ হিসেবে ধরে।'),
      why: 'profile.yearsSinceMenarche<1', sources: ['pcos2023alg'] });
  } else if (cycle.n_intervals < 3) {
    missing.push({ id: 'missing.cycles', text: T(`Log at least 4 period start dates (you have ${cycle.periods_logged}) so cycle length can be compared with guideline ranges.`, `চক্রের দৈর্ঘ্য তুলনা করতে অন্তত ৪টি মাসিক শুরুর তারিখ লিখুন (এখন আছে ${cycle.periods_logged}টি)।`) });
  } else {
    const outside = cycle.intervals.filter((x) => x.days < 21 || x.days > hi).length;
    if (outside) {
      const lvl = outside >= 2 ? 'discuss' : 'attention';
      add({ id: 'cycle.outside_range', level: lvl,
        title: T(`${outside} of ${cycle.n_intervals} cycles were outside ${21}–${hi} days`, `${cycle.n_intervals}টির মধ্যে ${outside}টি চক্র ${21}–${hi} দিনের বাইরে`),
        detail: T(`Your logged cycles ranged from ${cycle.shortest} to ${cycle.longest} days (median ${cycle.median}). The 2023 international PCOS guideline describes cycles shorter than 21 or longer than ${hi} days as irregular${stage === 'unknown' ? ' (adult range used because years since your first period are not recorded)' : ''}. Irregular cycles have several possible causes; PCOS is one of them.`,
          `আপনার লেখা চক্র ${cycle.shortest} থেকে ${cycle.longest} দিন (মধ্যমা ${cycle.median})। ২০২৩ সালের আন্তর্জাতিক PCOS নির্দেশিকা ২১ দিনের কম বা ${hi} দিনের বেশি চক্রকে অনিয়মিত বলে। এর একাধিক কারণ থাকতে পারে; PCOS তার একটি।`),
        why: `${outside} interval(s) <21 or >${hi} days`, data: { intervals: cycle.intervals.map((x) => x.days) }, sources: ['pcos2023', 'pcos2023alg'] });
      if (lvl === 'discuss') discuss.push({ id: 'discuss.irregular', text: T('My cycles are often outside 21–35 days. Should my cycle pattern be assessed?', 'আমার চক্র প্রায়ই ২১–৩৫ দিনের বাইরে থাকে। এটা কি মূল্যায়ন করা দরকার?'), from: 'cycle.outside_range' });
    } else {
      add({ id: 'cycle.within_range', level: 'info', title: T(`All ${cycle.n_intervals} logged cycles were 21–${hi} days`, `লেখা ${cycle.n_intervals}টি চক্রই ২১–${hi} দিনের মধ্যে`),
        detail: T('Your logged cycle lengths fall inside the guideline range. Ovulation problems can still occur with regular cycles, so mention other symptoms to your clinician.', 'আপনার চক্রের দৈর্ঘ্য নির্দেশিকার সীমার মধ্যে। নিয়মিত চক্রেও ডিম্বস্ফোটনের সমস্যা থাকতে পারে, তাই অন্য উপসর্গ থাকলে চিকিৎসককে জানান।'),
        why: 'all intervals within range', sources: ['pcos2023'] });
    }
    if (cycle.over_90) {
      add({ id: 'cycle.over_90', level: 'discuss', title: T('A gap of more than 90 days between periods', 'দুই মাসিকের মাঝে ৯০ দিনের বেশি বিরতি'),
        detail: T('The guideline treats any single cycle longer than 90 days (more than a year after the first period) as irregular. A long gap is worth discussing even if other cycles were regular.', 'প্রথম মাসিকের এক বছর পর কোনো একটি চক্র ৯০ দিনের বেশি হলে নির্দেশিকা তা অনিয়মিত ধরে। অন্য চক্র নিয়মিত হলেও এটি আলোচনা করা দরকার।'),
        why: `longest interval ${cycle.longest} days`, sources: ['pcos2023alg'] });
      discuss.push({ id: 'discuss.gap90', text: T(`I had a ${cycle.longest}-day gap between periods.`, `আমার দুই মাসিকের মাঝে ${cycle.longest} দিনের বিরতি ছিল।`), from: 'cycle.over_90' });
    }
    if (cycle.variation != null && cycle.n_intervals >= 3) {
      const limit = 9; // FIGO 2018: ≤7–9 days depending on age; the wider bound avoids over-flagging
      add({ id: 'cycle.variability', level: cycle.variation > limit ? 'attention' : 'info',
        title: T(`Cycle-to-cycle variation: ${days(cycle.variation)}`, `চক্র থেকে চক্রে পার্থক্য: ${cycle.variation} দিন`),
        detail: cycle.variation > limit
          ? T(`Your shortest and longest cycles differ by ${cycle.variation} days. FIGO describes a variation of up to about 7–9 days (depending on age) as regular.`, `আপনার সবচেয়ে ছোট ও বড় চক্রের পার্থক্য ${cycle.variation} দিন। FIGO বয়সভেদে প্রায় ৭–৯ দিন পর্যন্ত পার্থক্যকে নিয়মিত ধরে।`)
          : T(`Your cycles vary by ${days(cycle.variation)}, within the up-to-7–9-day variation FIGO describes as regular.`, `আপনার চক্রের পার্থক্য ${cycle.variation} দিন, যা FIGO-র ৭–৯ দিনের নিয়মিত সীমার মধ্যে।`),
        why: `max-min = ${cycle.variation}`, sources: ['figo2018'] });
    }
    if (cycle.cycles_per_year != null && cycle.cycles_per_year < 8) {
      add({ id: 'cycle.few_per_year', level: 'discuss', title: T(`About ${cycle.cycles_per_year} periods per year`, `বছরে প্রায় ${cycle.cycles_per_year}টি মাসিক`),
        detail: T('Fewer than 8 cycles a year is one of the guideline’s descriptions of irregular cycles. This estimate is based only on what you logged.', 'বছরে ৮টির কম চক্র নির্দেশিকার অনিয়মিত চক্রের একটি সংজ্ঞা। এই হিসাব শুধু আপনার লেখা তথ্যের ভিত্তিতে।'),
        why: `annualised over ${cycle.span_days} days`, sources: ['pcos2023alg'] });
    }
  }
  if (!ctxBlock && cycle.days_since_last != null && cycle.n_intervals >= 1) {
    const expected = Math.max(35, (cycle.median || 28) + 7);
    if (cycle.days_since_last > expected) {
      add({ id: 'cycle.late', level: cycle.days_since_last > 90 ? 'discuss' : 'attention',
        title: T(`${cycle.days_since_last} days since your last logged period`, `শেষ লেখা মাসিকের পর ${cycle.days_since_last} দিন`),
        detail: T('This is longer than your usual pattern. If pregnancy is possible, a pregnancy test is a sensible first step. Pain or bleeding with a possible pregnancy needs urgent care.', 'এটি আপনার স্বাভাবিক ধরনের চেয়ে বেশি। গর্ভধারণের সম্ভাবনা থাকলে আগে প্রেগন্যান্সি টেস্ট করুন। সম্ভাব্য গর্ভাবস্থায় ব্যথা বা রক্তপাত হলে জরুরি চিকিৎসা নিন।'),
        why: `days_since_last ${cycle.days_since_last} > ${expected}`, sources: ['pcos2023alg'] });
    }
  }
  if (cycle.prolonged_periods) {
    add({ id: 'cycle.prolonged', level: 'attention', title: T(`${cycle.prolonged_periods} period(s) lasted more than 8 days`, `${cycle.prolonged_periods}টি মাসিক ৮ দিনের বেশি স্থায়ী`),
      detail: T('FIGO describes bleeding for more than 8 days as prolonged. It is worth mentioning at your next visit.', 'FIGO ৮ দিনের বেশি রক্তপাতকে দীর্ঘস্থায়ী বলে। পরের ভিজিটে এটি জানান।'), why: 'duration>8', sources: ['figo2018'] });
  }

  // ---- clinical androgen features (self-logged) ----
  if (sym.hirsutism >= 3) {
    add({ id: 'symptom.hirsutism', level: 'discuss', title: T('Unwanted hair growth logged on ' + sym.hirsutism + ' days', sym.hirsutism + ' দিন অবাঞ্ছিত লোম লেখা হয়েছে'),
      detail: T('The guideline uses unwanted coarse hair growth (hirsutism), assessed by a clinician, as a clinical sign of androgen excess.', 'চিকিৎসকের মূল্যায়ন করা অবাঞ্ছিত মোটা লোম (হারসুটিজম) নির্দেশিকায় অ্যান্ড্রোজেন আধিক্যের একটি লক্ষণ।'), why: 'symptom logs, 90 days', sources: ['pcos2023'] });
    discuss.push({ id: 'discuss.hirsutism', text: T('I have unwanted hair growth. Could it be assessed (for example with a hirsutism score)?', 'আমার অবাঞ্ছিত লোম আছে। এটি কি মূল্যায়ন করা যায়?'), from: 'symptom.hirsutism' });
  }
  if (sym.acne >= 5 || sym.hair_thinning >= 3) {
    add({ id: 'symptom.skin', level: 'attention', title: T('Persistent acne or hair thinning logged', 'দীর্ঘস্থায়ী ব্রণ বা চুল পাতলা হওয়া লেখা হয়েছে'),
      detail: T('Acne and scalp hair thinning have many causes and alone are less specific for androgen excess, but they are worth mentioning together with your cycle pattern.', 'ব্রণ ও চুল পাতলা হওয়ার অনেক কারণ আছে, শুধু এগুলো দিয়ে অ্যান্ড্রোজেন আধিক্য বোঝা যায় না, তবে চক্রের তথ্যের সঙ্গে জানানো উচিত।'),
      why: `acne ${sym.acne} d, thinning ${sym.hair_thinning} d`, sources: ['pcos2023'] });
  }

  // ---- verified labs ----
  const flagged = (code) => lab[code] && lab[code].latest.status === 'high';
  if (flagged('testosterone_total') || flagged('testosterone_free')) {
    const t = lab.testosterone_free && flagged('testosterone_free') ? lab.testosterone_free : lab.testosterone_total;
    add({ id: 'lab.androgen_high', level: 'discuss', title: T(`${t.test_name} above the printed range`, `${t.test_name} রিপোর্টের সীমার উপরে`),
      detail: T(`Your verified result ${t.latest.value} ${t.unit} (${t.latest.date || 'date unknown'}) is above the range printed on the report. Androgen results depend on the assay and timing, so your clinician should interpret it.`, `আপনার যাচাই করা ফলাফল ${t.latest.value} ${t.unit} রিপোর্টে ছাপা সীমার উপরে। পরীক্ষার পদ্ধতি ও সময়ের ওপর ফলাফল নির্ভর করে, তাই চিকিৎসক ব্যাখ্যা করবেন।`),
      why: 'verified observation range_status=high', sources: ['pcos2023alg'] });
    discuss.push({ id: 'discuss.androgen', text: T('My testosterone result was above the lab range. What does it mean together with my cycles?', 'আমার টেস্টোস্টেরন রিপোর্টের সীমার উপরে। চক্রের সঙ্গে মিলিয়ে এর অর্থ কী?'), from: 'lab.androgen_high' });
  }
  for (const code of ['tsh', 'prolactin']) {
    if (flagged(code) || (lab[code] && lab[code].latest.status === 'low')) {
      const t = lab[code];
      add({ id: 'lab.exclusion.' + code, level: 'discuss', title: T(`${t.test_name} outside the printed range`, `${t.test_name} রিপোর্টের সীমার বাইরে`),
        detail: T('Thyroid and prolactin problems can also cause irregular periods; the guideline lists them among conditions to rule out before considering PCOS.', 'থাইরয়েড ও প্রোল্যাকটিনের সমস্যাও অনিয়মিত মাসিকের কারণ হতে পারে; PCOS বিবেচনার আগে নির্দেশিকা এগুলো বাদ দিতে বলে।'),
        why: `verified ${code} ${t.latest.status}`, sources: ['pcos2023alg'] });
      discuss.push({ id: 'discuss.' + code, text: T(`My ${t.test_name} was outside the range. Could it explain my cycle changes?`, `আমার ${t.test_name} সীমার বাইরে। এটা কি মাসিকের পরিবর্তনের কারণ হতে পারে?`), from: 'lab.exclusion.' + code });
    }
  }
  const glyc = lab.hba1c || lab.glucose_fasting;
  if (glyc) {
    const isA1c = glyc.test_code === 'hba1c';
    const v = glyc.latest.value;
    // ADA 2026 thresholds; units must match (% for HbA1c, mg/dL for fasting glucose; mmol/L converted).
    let fg = v; if (!isA1c && /mmol/i.test(glyc.unit)) fg = v * 18.0;
    const band = isA1c ? (v >= 6.5 ? 'diabetes_range' : v >= 5.7 ? 'prediabetes_range' : 'normal') : (fg >= 126 ? 'diabetes_range' : fg >= 100 ? 'prediabetes_range' : 'normal');
    const unitOk = isA1c ? /%|^$/.test(glyc.unit) : /mg|mmol/i.test(glyc.unit);
    if (unitOk && band !== 'normal') {
      add({ id: 'lab.glycaemic', level: 'discuss', title: T(`${glyc.test_name} in the ${band === 'diabetes_range' ? 'diabetes' : 'prediabetes'} range by ADA thresholds`, `ADA মানদণ্ডে ${glyc.test_name} ${band === 'diabetes_range' ? 'ডায়াবেটিস' : 'প্রিডায়াবেটিস'} সীমায়`),
        detail: T(`Your verified ${glyc.test_name} was ${v} ${glyc.unit}. ADA uses HbA1c 5.7–6.4% or fasting glucose 100–125 mg/dL for prediabetes, and needs a confirmatory test before diagnosing diabetes. Only a clinician can diagnose.`, `আপনার যাচাই করা ${glyc.test_name} ${v} ${glyc.unit}। ADA প্রিডায়াবেটিসের জন্য HbA1c ৫.৭–৬.৪% বা খালি পেটে গ্লুকোজ ১০০–১২৫ mg/dL ব্যবহার করে, আর ডায়াবেটিস নির্ণয়ে নিশ্চিতকরণ পরীক্ষা লাগে। শুধু চিকিৎসক রোগ নির্ণয় করতে পারেন।`),
        why: `${glyc.test_code}=${v} ${glyc.unit} → ${band}`, sources: ['ada2026', 'pcos2023'] });
      discuss.push({ id: 'discuss.glycaemic', text: T('My blood sugar result was above the normal range. Do I need a repeat or an oral glucose tolerance test?', 'আমার রক্তে শর্করা স্বাভাবিকের চেয়ে বেশি। আবার পরীক্ষা বা OGTT দরকার কি?'), from: 'lab.glycaemic' });
    }
  }

  // ---- trends that crossed the printed range ----
  for (const t of trends) {
    if (t.crossed_range) {
      add({ id: 'trend.' + t.test_code, level: 'attention', title: T(`${t.test_name} moved from ${STATUS_EN[t.previous.status]} to ${STATUS_EN[t.latest.status]}`, `${t.test_name}: ${STATUS_BN[t.previous.status]} থেকে ${STATUS_BN[t.latest.status]}`),
        detail: T(`${t.previous.value} → ${t.latest.value} ${t.unit} (${t.previous.date || '?'} → ${t.latest.date || '?'}). Ranges differ between labs; compare with your clinician.`, `${t.previous.value} → ${t.latest.value} ${t.unit}। ল্যাবভেদে সীমা আলাদা; চিকিৎসকের সঙ্গে মিলিয়ে দেখুন।`),
        why: 'two verified results, same unit, different range status', sources: [] });
    }
  }

  // ---- missing information that matters for a PCOS assessment ----
  const irregularSignal = items.some((i) => ['cycle.outside_range', 'cycle.over_90', 'cycle.few_per_year'].includes(i.id) && i.level !== 'info');
  const androgenSignal = items.some((i) => i.id === 'symptom.hirsutism' || i.id === 'lab.androgen_high');
  if (irregularSignal || androgenSignal) {
    for (const [code, en, bn] of [['tsh', 'TSH (thyroid)', 'TSH (থাইরয়েড)'], ['prolactin', 'Prolactin', 'প্রোল্যাকটিন'], ['fsh', 'FSH', 'FSH'], ['ohp17', '17-OH progesterone', '১৭-OH প্রোজেস্টেরন']]) {
      if (!lab[code]) missing.push({ id: 'missing.' + code, text: T(`No verified ${en} result. The guideline uses it to rule out other causes of irregular cycles or androgen excess.`, `যাচাই করা ${bn} ফলাফল নেই। অনিয়মিত চক্র বা অ্যান্ড্রোজেন আধিক্যের অন্য কারণ বাদ দিতে নির্দেশিকা এটি ব্যবহার করে।`), sources: ['pcos2023alg'] });
    }
    if (irregularSignal && !androgenSignal && !lab.testosterone_total && !lab.testosterone_free) {
      missing.push({ id: 'missing.testosterone', text: T('No verified testosterone result. With irregular cycles and no clear clinical signs, the guideline suggests testing for biochemical androgen excess.', 'যাচাই করা টেস্টোস্টেরন ফলাফল নেই। অনিয়মিত চক্রে ক্লিনিক্যাল লক্ষণ না থাকলে নির্দেশিকা রক্ত পরীক্ষা করতে বলে।'), sources: ['pcos2023alg'] });
    }
  }
  const lastGlyc = [lab.hba1c, lab.glucose_fasting, lab.glucose_2h].filter(Boolean).map((t) => t.latest.date).filter(Boolean).sort().pop();
  if ((irregularSignal || androgenSignal) && (!lastGlyc || dn(today) - dn(lastGlyc) > 3 * 365)) {
    missing.push({ id: 'missing.glycaemic', text: T('No verified blood-sugar test in the last 3 years. The guideline recommends checking glycaemic status in PCOS and repeating it every 1–3 years.', 'গত ৩ বছরে যাচাই করা রক্তে শর্করার পরীক্ষা নেই। PCOS-এ নির্দেশিকা শর্করা পরীক্ষা ও প্রতি ১–৩ বছরে পুনরায় পরীক্ষার কথা বলে।'), sources: ['pcos2023'] });
  }
  if (sym.logged_days < 20) {
    missing.push({ id: 'missing.symptoms', text: T(`Only ${sym.logged_days} daily check-ins in the last 90 days. Regular check-ins make symptom patterns more reliable.`, `গত ৯০ দিনে মাত্র ${sym.logged_days}টি দৈনিক তথ্য। নিয়মিত লিখলে উপসর্গের ধরন বেশি নির্ভরযোগ্য হয়।`) });
  }

  const dataPoints = cycle.periods_logged + sym.logged_days + trends.reduce((a, t) => a + t.n, 0);
  const confidence = cycle.n_intervals >= 6 && sym.logged_days >= 45 ? 'good' : cycle.n_intervals >= 3 ? 'limited' : 'insufficient';

  return {
    version: ENGINE_VERSION, generated_for: today, confidence, data_points: dataPoints,
    cycle, symptoms: sym, trends, items, discuss, missing,
    disclaimer: T('Educational summary of your own records using published guideline thresholds. It is not a diagnosis, does not rule PCOS in or out and is not clinically validated.', 'প্রকাশিত নির্দেশিকার মানদণ্ডে আপনার নিজের তথ্যের শিক্ষামূলক সারাংশ। এটি রোগনির্ণয় নয়, PCOS নিশ্চিত বা বাতিল করে না এবং ক্লিনিক্যালি যাচাই করা হয়নি।'),
    sources: SOURCES,
  };
}

/**
 * Compact, serialisable evidence section for the Doctor Visit Summary (also stored in share
 * snapshots). Only "discuss" and "attention" items, missing tests and personalised questions.
 */
export function summarizeForVisit(ev, genericQuestions = []) {
  const titleOf = (id) => SOURCES[id]?.title || id;
  const items = ev.items.filter((i) => i.level !== 'info').slice(0, 8).map((i) => ({
    level: i.level, title: i.title, detail: i.detail, why: i.why, sources: (i.sources || []).map(titleOf),
  }));
  const personal = ev.discuss.map((d) => [d.text.en, d.text.bn]);
  const seen = new Set(personal.map((q) => q[0]));
  const questions = [...personal, ...genericQuestions.filter((q) => !seen.has(q[0]))].slice(0, 5);
  return {
    version: ev.version, confidence: ev.confidence,
    cycle: { median: ev.cycle.median, variation: ev.cycle.variation, cycles_per_year: ev.cycle.cycles_per_year, intervals: ev.cycle.intervals.slice(-6).map((x) => x.days), n: ev.cycle.n_intervals },
    trends: ev.trends.filter((t) => t.previous).slice(0, 6).map((t) => ({ test: t.test_name, unit: t.unit, from: t.previous.value, to: t.latest.value, from_date: t.previous.date, to_date: t.latest.date, direction: t.direction, crossed: !!t.crossed_range })),
    items, missing: ev.missing.slice(0, 6).map((m) => m.text), questions,
    disclaimer: ev.disclaimer,
  };
}
