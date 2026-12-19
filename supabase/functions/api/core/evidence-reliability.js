// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.
// OvaCare AI — local evidence provenance and retrospective forecast validation.
// No diagnosis, medical risk score, probability, model service, or personal-data transmission.
const DAY = 86400000;
const day = d => {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return NaN;
  const n = Date.parse(d + 'T00:00:00Z');
  return Number.isFinite(n) && new Date(n).toISOString().slice(0,10) === d ? n / DAY : NaN;
};
const date = n => new Date(n * DAY).toISOString().slice(0,10);
const average = a => a.reduce((s,x) => s+x,0)/a.length;
const rounded = n => Math.round(n*10)/10;

// Preserve OvaCare's original eligibility rule and six-interval rolling-average estimator.
export function cycleEstimate(intervals) {
  const gaps = intervals.slice(-6);
  const mean = gaps.length ? Math.round(average(gaps)) : null;
  if (gaps.length < 3) return {estimate:null,mean,reason:'insufficient'};
  if (gaps.some(g => !Number.isFinite(g) || g<21 || g>35) || Math.max(...gaps)-Math.min(...gaps)>7)
    return {estimate:null,mean,reason:'variable'};
  return {estimate:mean,mean,reason:'eligible'};
}

export function confirmedStarts(records, today) {
  const end = day(today);
  if (!Number.isFinite(end)) return [];
  return [...new Set((records || []).filter(r => r && !r.is_demo && r.explicit !== false &&
    Number.isFinite(day(r.start_date)) && day(r.start_date)<=end).map(r=>r.start_date))].sort();
}

// Walk-forward backtest: predict each known interval using ONLY earlier intervals.
// Fixed 28-day and most-recent-interval references are measured on the same eligible cases.
// This is retrospective agreement with recorded dates, not future accuracy or clinical validation.
export function auditCycleEstimate(records,today) {
  const starts=confirmedStarts(records,today);
  const intervals=starts.slice(1).map((d,i)=>day(d)-day(starts[i]));
  const trials=[];
  for(let i=3;i<intervals.length;i++){
    const earlier=intervals.slice(0,i), actual=intervals[i], decision=cycleEstimate(earlier);
    const prediction=decision.estimate;
    trials.push({from:starts[i],to:starts[i+1],actual,prediction,
      baseline28:28,baselineLast:earlier.at(-1),reason:decision.reason});
  }
  const issued=trials.filter(t=>t.prediction!==null);
  const mae=(key)=>issued.length?rounded(average(issued.map(t=>Math.abs(t[key]-t.actual)))):null;
  const current=cycleEstimate(intervals);
  return {starts:starts.length,intervals:intervals.length,opportunities:trials.length,
    issued:issued.length,withheld:trials.length-issued.length,coverage:trials.length?rounded(100*issued.length/trials.length):null,
    meanAbsoluteError:mae('prediction'),fixed28Error:mae('baseline28'),lastIntervalError:mae('baselineLast'),
    currentReason:current.reason,trials};
}

// Cross-check BOTH the current report version and its active verification. A value from an
// invalidated, pending, mismatched or older version must never feed the evidence profile.
export function verifiedEvidence({reports=[], verifications=[], observations=[]}={}) {
  const current=new Map(reports.filter(r=>r.status==='verified'&&!r.is_demo&&r.current_version_id).map(r=>[r.id,r.current_version_id]));
  const active=new Map(verifications.filter(v=>v.id&&v.report_version_id&&!v.invalidated_at&&!v.is_demo).map(v=>[v.id,v.report_version_id]));
  const rows=observations.filter(o=>!o.is_demo&&o.report_id&&o.report_version_id&&
    current.get(o.report_id)===o.report_version_id&&active.get(o.verification_id)===o.report_version_id);
  return {rows,excluded:observations.length-rows.length,confirmedReports:current.size};
}
