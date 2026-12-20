import assert from 'node:assert/strict';
import { identifyMedicine, assessMedicines, BD_PRODUCTS, INGREDIENTS, MED_RULES, MED_SOURCES, STATE_TEXT } from '../core/medicine-safety.js';

const item = (q) => { const r = identifyMedicine(q); assert.equal(r.status, 'identified', q + ' should identify, got ' + r.status); const c = r.candidates[0]; return { label: c.label, identified: true, ingredients: c.ingredients }; };
let n = 0; const t = (name, fn) => { fn(); n++; };

// --- data integrity: every reference resolves; no product without a source.
t('integrity', () => {
  for (const p of BD_PRODUCTS) { assert.ok(MED_SOURCES[p.source], p.brand + ' source'); for (const i of p.ingredients) assert.ok(INGREDIENTS[i.id], p.brand + ' ' + i.id); }
  for (const r of MED_RULES) { assert.ok(MED_SOURCES[r.source], r.title); r.ids.forEach((id) => assert.ok(INGREDIENTS[id], r.title + ' ' + id)); }
  for (const [id, ing] of Object.entries(INGREDIENTS)) assert.ok(MED_SOURCES[ing.source], id);
  for (const [, url] of Object.values(MED_SOURCES)) assert.match(url, /^https:\/\//);
});

// --- identification
t('generic names', () => { for (const q of ['paracetamol', 'Metformin', 'levothyroxine', 'folic acid', 'Vitamin D3', 'myo-inositol', "St John's wort", 'acetaminophen', 'মেটফরমিন']) item(q); });
t('local brands', () => {
  assert.deepEqual(item('Napa').ingredients.map((i) => i.id), ['paracetamol']);
  assert.deepEqual(item('napa extra').ingredients.map((i) => i.id), ['paracetamol', 'caffeine']);
  assert.deepEqual(item('N-MAX').ingredients.map((i) => i.id), ['ibuprofen', 'paracetamol']);
  assert.deepEqual(item('Calbo-D').ingredients.map((i) => i.id), ['calcium', 'vitamin_d']);
  assert.deepEqual(item('Feofol').ingredients.map((i) => i.id), ['iron', 'folic_acid']);
  assert.deepEqual(item('Femara').ingredients.map((i) => i.id), ['letrozole']);
});
t('Oramet catalog: verified regular and sustained-release formulations, Bangla aliases', () => {
  for (const q of ['Oramet','Oramet 500','Oramet-850','Oramet SR','Oramet-SR 500 mg','Oramet SR 1000','ওরামেট ৫০০','ওরামেট এসআর ১০০০','অরামেট']) {
    const r=identifyMedicine(q);assert.equal(r.status,'identified',q);assert.deepEqual(r.candidates[0].ingredients.map(i=>i.id),['metformin']);assert.equal(r.candidates[0].checkedOn,'2026-12-21');
  }
  assert.equal(identifyMedicine('Oramet 850').candidates[0].strength,'850 mg');
  assert.equal(identifyMedicine('Oramet-SR 1000 mg').candidates[0].form,'Sustained-release tablet');
  assert.equal(identifyMedicine('Oramet 1000').status,'not_found');
  assert.equal(identifyMedicine('Oramet SR 850').status,'not_found');
  assert.notEqual(identifyMedicine('Oramet Plus').status,'identified');
  assert.equal(assessMedicines([item('Oramet 500'),item('Comet 500')]).state,'interaction');
});
t('strength and form words', () => {
  const r = identifyMedicine('Comet XR 1000mg tablet');
  assert.equal(r.status, 'identified'); assert.equal(r.candidates[0].strength, '1000 mg');
  const s = identifyMedicine('Napa 500 tab'); assert.equal(s.status, 'identified'); assert.equal(s.candidates[0].strength, '500 mg');
  const u = identifyMedicine('Thyrox 75'); assert.equal(u.status, 'not_found'); assert.equal(u.reason, 'strength_mismatch');
  assert.notEqual(identifyMedicine('Napa Plus').status, 'identified'); assert.equal(identifyMedicine('Napa Extra 500 + 150mg').status, 'not_found'); assert.equal(identifyMedicine('Thyrox 12.5mcg').candidates[0].strength,'12.5 mcg');
  const b = identifyMedicine('Comet'); assert.equal(b.status, 'identified'); assert.match(b.candidates[0].strength, /Strengths listed/);
});
t('misspellings are suggestions, never auto-identified', () => {
  for (const [q, want] of [['metfromin', 'Metformin'], ['paracetamole', null], ['levothyroxin', 'Levothyroxine'], ['napaa', 'Napa'], ['comett', 'Comet']]) {
    const r = identifyMedicine(q);
    if (want === null) { assert.equal(r.status, 'identified'); continue; } // listed alias
    assert.ok(['suggest', 'choose'].includes(r.status), q + ' -> ' + r.status);
    assert.ok(r.candidates.some((c) => c.label === want), q + ' should suggest ' + want);
  }
});
t('partial names ask the user to choose', () => { const r = identifyMedicine('napa e'); assert.equal(r.status, 'choose'); assert.ok(r.candidates.length >= 1); });
t('fictional, random and empty input', () => {
  assert.equal(identifyMedicine('').status, 'empty');
  assert.equal(identifyMedicine('   ').status, 'empty');
  assert.equal(identifyMedicine('12345').status, 'invalid');
  assert.equal(identifyMedicine('!!!???').status, 'invalid');
  assert.equal(identifyMedicine('x'.repeat(120)).status, 'invalid');
  for (const q of ['Zorblaxin', 'qwertyuiop', 'Ovacurex forte', 'asdf']) assert.equal(identifyMedicine(q).status, 'not_found', q);
});

// --- assessment: never "safe" by default
t('unknown item cannot produce a clean result', () => {
  const a = assessMedicines([item('Napa'), { label: 'Zorblaxin', identified: false }]);
  assert.equal(a.state, 'insufficient'); assert.deepEqual(a.unknown, ['Zorblaxin']);
  const only = assessMedicines([{ label: 'Zorblaxin', identified: false }]);
  assert.equal(only.state, 'insufficient');
  assert.notEqual(only.state, 'none_found');
});
t('single identified item asks for more, not "safe"', () => { assert.equal(assessMedicines([item('Comet')]).state, 'single'); });
t('duplicate paracetamol is detected across brands', () => {
  const a = assessMedicines([item('Napa'), item('N-MAX')]);
  assert.equal(a.state, 'interaction'); assert.ok(a.findings.some((f) => f.kind === 'duplicate' && /Paracetamol/.test(f.title)));
});
t('known interactions', () => {
  assert.equal(assessMedicines([item('Thyrox 50'), item('Feofol')]).state, 'interaction');
  assert.equal(assessMedicines([item('Thyrox'), item('Calbo-D')]).state, 'interaction');
  assert.equal(assessMedicines([item('ibuprofen'), item('mefenamic acid')]).state, 'interaction');
  assert.equal(assessMedicines([item('combined pill'), item('tranexamic acid')]).state, 'interaction');
  assert.equal(assessMedicines([item('spironolactone'), item('potassium')]).state, 'interaction');
});
t('precautions', () => { assert.equal(assessMedicines([item('Feofol'), item('Calbo-D')]).state, 'precaution'); assert.equal(assessMedicines([item('Comet'), item('vitamin b12')]).state, 'precaution'); });
t('no rule fired is labelled limited, not safe', () => {
  const a = assessMedicines([item('Comet'), item('folic acid')]);
  assert.equal(a.state, 'none_found'); assert.match(STATE_TEXT.none_found.text, /not a safety clearance/);
});
t('interaction outranks unknown, and unknown is still reported', () => {
  const a = assessMedicines([item('Napa'), item('N-MAX'), { label: 'Mystery syrup', identified: false }]);
  assert.equal(a.state, 'interaction'); assert.deepEqual(a.unknown, ['Mystery syrup']);
});
t('health context with consent', () => {
  assert.equal(assessMedicines([item('Femara')], { pregnant: true }).state, 'review');
  assert.equal(assessMedicines([item('Comet')], { kidney: true }).state, 'review');
  assert.equal(assessMedicines([item('Napa')], { liver: true }).state, 'review');
  assert.equal(assessMedicines([item('Femara')]).state, 'single');
});
t('no text gives doses or tells the user to stop treatment', () => {
  const all = [...MED_RULES.map((r) => r.action + r.detail), ...Object.values(STATE_TEXT).map((s) => s.text), ...Object.values(INGREDIENTS).map((i) => i.caution + i.uses)].join(' ');
  assert.doesNotMatch(all, /\b(stop taking|discontinue|increase your dose|reduce your dose|safe to take|it is safe)\b/i);
  assert.doesNotMatch(all, /\btake \d+\s?(mg|mcg|tablets?)\b/i);
});
console.log(`PASS medicine-safety: ${n} groups — identification (generic, Bangladeshi brands, strengths, misspellings, partial, fictional, random, empty) and screening states (never safe by default).`);
