import assert from 'node:assert/strict';
import {auditCycleEstimate,cycleEstimate,confirmedStarts,verifiedEvidence} from '../core/evidence-reliability.js';
const starts=lengths=>{let n=Date.parse('2024-01-01');return [{start_date:new Date(n).toISOString().slice(0,10)},...lengths.map(v=>({start_date:new Date(n+=v*86400000).toISOString().slice(0,10)}))]};
const now='2026-12-20';
assert.equal(cycleEstimate([28,28]).estimate,null);
assert.equal(cycleEstimate([28,29,30]).estimate,29);
assert.equal(cycleEstimate([28,36,28]).estimate,null);
assert.equal(cycleEstimate([21,29,28]).estimate,null);
assert.equal(cycleEstimate([80,27,28,29,28,28,29]).estimate,28);
let a=auditCycleEstimate(starts([30,30,30,30,30,30]),now);
assert.equal(a.issued,3);assert.equal(a.meanAbsoluteError,0);assert.equal(a.fixed28Error,2);
a=auditCycleEstimate(starts([27,28,29,35,28,28,28,28]),now);
assert.equal(a.trials[0].prediction,28,'no future leakage: actual 35 cannot influence first estimate');
assert.equal(a.trials[0].actual,35);
assert.equal(a.trials[1].prediction,null,'previous 35 and 27 differ by 8, so next result must be withheld');
assert.equal(a.issued+a.withheld,a.opportunities);
a=auditCycleEstimate(starts([51,53,98,51,65]),now);assert.equal(a.issued,0);assert.equal(a.meanAbsoluteError,null);
a=auditCycleEstimate(starts([28,28,28]),now);assert.equal(a.opportunities,0);assert.equal(a.coverage,null);
assert.deepEqual(confirmedStarts([{start_date:'2026-02-31'},{start_date:'2026-03-01'},{start_date:'2026-03-01'},{start_date:'2027-01-01'},{start_date:'2026-02-28',is_demo:true},{start_date:'2026-02-27',explicit:false}],now),['2026-03-01']);
const reports=[{id:'r',current_version_id:'v2',status:'verified'},{id:'p',current_version_id:'vp',status:'needs_review'},{id:'r3',current_version_id:'v3',status:'verified'}];
const verifications=[{id:'old',report_version_id:'v1'},{id:'active',report_version_id:'v2'},{id:'revoked',report_version_id:'v2',invalidated_at:'2026-12-01'},{id:'pending',report_version_id:'vp'},{id:'other',report_version_id:'v3'}];
const obs=(id,report_id,report_version_id,verification_id)=>({id,report_id,report_version_id,verification_id});
const observations=[obs('good','r','v2','active'),obs('old','r','v1','old'),obs('revoked','r','v2','revoked'),obs('pending','p','vp','pending'),obs('wrong report','r3','v2','active'),obs('wrong verification','r','v2','other'),obs('missing','r','v2',null),{...obs('demo','r','v2','active'),is_demo:true}];
const proof=verifiedEvidence({reports,verifications,observations});
assert.deepEqual(proof.rows.map(r=>r.id),['good']);
assert.equal(proof.excluded,7);assert.equal(verifiedEvidence({observations}).rows.length,0);
console.log('PASS: retrospective estimate, abstention, date hygiene, leakage prevention, and verified evidence provenance (7 rejected sentinels).');

// Fixed synthetic scenario suite: report all opportunities/abstentions. Compare methods on issued cases only.
// No accuracy or clinical performance claim: these are artificial sequences, not patient outcomes.
const scenarios={
 stable28:[28,28,28,28,28,28,28,28],
 stable30:[30,30,30,30,30,30,30,30],
 variableSmall:[27,30,28,29,26,28,29,30],
 gradualChange:[25,26,27,28,29,30,31,32],
 alternating:[26,31,26,31,26,31,26,31],
 lateShift:[28,28,28,28,45,45,28,28],
 irregular:[51,53,98,51,65,42,57,91],
 insufficient:[29,30,31],
 rangeBoundary:[21,22,21,24,23,24,25,26],
 outlierRecovery:[28,28,28,70,28,28,28,28,28,28,28,28],
};
const result=Object.entries(scenarios).map(([name,seq])=>({name,...auditCycleEstimate(starts(seq),now)}));
const all=result.flatMap(x=>x.trials),issued=all.filter(x=>x.prediction!==null),mae=k=>Number((issued.reduce((s,t)=>s+Math.abs(t[k]-t.actual),0)/issued.length).toFixed(2));
console.table(result.map(({name,opportunities,issued,withheld,meanAbsoluteError,fixed28Error,lastIntervalError})=>({name,opportunities,issued,withheld,meanAbsoluteError,fixed28Error,lastIntervalError})));
console.log(JSON.stringify({scenarios:result.length,opportunities:all.length,issued:issued.length,withheld:all.length-issued.length,meanAbsoluteError:mae('prediction'),fixed28Error:mae('baseline28'),lastIntervalError:mae('baselineLast')}));
