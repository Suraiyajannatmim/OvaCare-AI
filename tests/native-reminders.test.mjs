import assert from 'node:assert/strict';
import {test} from 'node:test';
import {reminderId,schedulePlan} from '../mobile/reminder-plan.mjs';

test('Dhaka scheduling merges duplicate events without putting health data on the lock screen',()=>{
 const now=Date.parse('2026-12-13T01:00:00Z');
 const medication={medication_name:'Synthetic private medicine',starts_on:'2026-12-13',ends_on:'2026-12-13',reminder_time:'08:00'};
 const tasks=[{status:'planned',title:'Private appointment',due_at:'2026-12-13T02:00:00Z',remind_before_minutes:0},
              {status:'done',due_at:'2026-12-13T03:00:00Z'}];
 const plan=schedulePlan(tasks,[medication],{},now);
 assert.equal(plan.length,1);
 assert.equal(plan[0].schedule.at.toISOString(),'2026-12-13T02:00:00.000Z');
 assert.ok(reminderId(plan[0].id));
 assert.doesNotMatch(JSON.stringify(plan),/Private appointment|Synthetic private medicine/);
 assert.deepEqual(schedulePlan([],[{...medication,archived_at:'2026-12-13'}],{},now),[]);
 assert.equal(schedulePlan([],[],{wellness:true,language:'bn'},now)[0].schedule.at.toISOString(),'2026-12-13T14:00:00.000Z');
});

test('an elapsed lead time keeps the appointment reminder and the plan stays under the iOS cap',()=>{
 const now=Date.parse('2026-12-13T01:00:00Z');
 const future={status:'planned',due_at:'2026-12-13T02:00:00Z',remind_before_minutes:120};
 assert.equal(schedulePlan([future],[],{},now)[0].schedule.at.toISOString(),'2026-12-13T02:00:00.000Z');
 const many=Array.from({length:100},(_,i)=>({status:'planned',due_at:new Date(now+(i+1)*60000).toISOString()}));
 assert.equal(schedulePlan(many,[],{},now).length,56);
});
