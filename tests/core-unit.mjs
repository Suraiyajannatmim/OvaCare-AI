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
