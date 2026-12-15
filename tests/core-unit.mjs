// Unit tests for shared core modules (no browser, no network).
import assert from 'node:assert/strict';
import { assessSafety, stripDosing, urgentNotice } from '../core/safety-core.js';
assert.equal(assessSafety('I am bleeding heavily').kind, 'urgent');
assert.equal(assessSafety('I have never fainted').kind, null);
assert.equal(assessSafety('What are the warning signs of heavy bleeding?').advisory, true);
assert.equal(assessSafety("I'm not suicidal, just stressed about exams").kind, null);
assert.equal(assessSafety("I'm not suicidal but I want to die").kind, 'self_harm');
assert.match(urgentNotice('self_harm', 'bn'), /৯৯৯/);
assert.equal(stripDosing('Take 500 milligrams twice a day. Rest well.'), 'Rest well.');
assert.equal(stripDosing('Do not stop your medicine without asking a doctor.'), 'Do not stop your medicine without asking a doctor.');
console.log('PASS core-unit: safety');
import { retrieve, citationsFor, KNOWLEDGE } from '../core/knowledge.js';
assert.equal(retrieve('What foods help with PCOS?')[0].id, 'lifestyle-pcos');
assert.equal(retrieve('মাসিক অনিয়মিত কেন হয়?')[0].id, 'cycle-irregular');
assert.equal(retrieve('ami ki khabo pcos e, bhat khabo?')[0].id, 'bd-food');
assert.equal(retrieve('my HbA1c is 6.1 what does it mean')[0].id, 'glucose');
assert.equal(retrieve('hello how are you').length, 0, 'no forced grounding for small talk');
{ const hits = retrieve('how do doctors diagnose pcos'); const c = citationsFor('Two of three features [K1]. Invented [K9].', hits);
  assert.ok(!c.text.includes('[K9]'), 'invented reference removed'); assert.equal(c.citations.length, 1); }
assert.ok(KNOWLEDGE.every((k) => k.text.length < 700 && !/\d+\s?(mg|mcg|iu)\b(?!\/)/i.test(k.text)), 'snippets short and dose-free');
console.log('PASS core-unit: knowledge retrieval');
{ const hits = retrieve('how do doctors diagnose pcos');
  const c = citationsFor('Two of three features【K1】. Ranges ［K1］ and (K2).', hits);
  assert.ok(c.text.includes('[K1]') && !c.text.includes('【'), 'full-width citation brackets normalised');
  console.log('PASS core-unit: citation bracket normalisation'); }
