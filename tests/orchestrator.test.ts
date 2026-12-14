// Forced provider-outage tests for the AI orchestration layer (mocked providers, no network).
import { generate, triage, type Provider } from '../supabase/functions/api/lib/orchestrator.ts';
function assertEquals(a: unknown, b: unknown) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error('expected ' + JSON.stringify(b) + ' got ' + JSON.stringify(a)); }

const ok = (id: string, text: string): Provider => ({ id, call: async () => text });
const down = (id: string, status = 503): Provider => ({ id, call: async () => { throw new Error(`${id} HTTP ${status}`); } });
const hang = (id: string): Provider => ({ id, call: () => new Promise(() => {}) });
const empty = (id: string): Provider => ({ id, call: async () => '   ' });

Deno.test('primary outage fails over to the secondary provider', async () => {
  const r = await generate([down('groq'), ok('gemini', 'answer')], [{ role: 'user', content: 'hi' }]);
  assertEquals(r.provider, 'gemini'); assertEquals(r.text, 'answer');
  assertEquals(r.attempts.map((a) => a.ok), [false, true]);
});
Deno.test('hung primary is abandoned after its timeout', async () => {
  const t0 = Date.now();
  const r = await generate([hang('groq'), ok('gemini', 'answer')], [{ role: 'user', content: 'hi' }], { timeoutMs: 200 });
  assertEquals(r.provider, 'gemini');
  if (Date.now() - t0 > 3000) throw Error('timeout not enforced');
});
Deno.test('empty completion counts as failure', async () => {
  const r = await generate([empty('groq'), ok('gemini', 'x')], [{ role: 'user', content: 'hi' }]);
  assertEquals(r.provider, 'gemini');
});
Deno.test('total outage returns no text and a full attempt log', async () => {
  const r = await generate([down('groq', 429), down('gemini', 503)], [{ role: 'user', content: 'hi' }]);
  assertEquals(r.provider, null); assertEquals(r.text, ''); assertEquals(r.attempts.length, 2);
});
Deno.test('triage maps labels and survives a provider outage', async () => {
  assertEquals((await triage([down('groq'), ok('gemini', '{"label":"crisis"}')], 'x'))?.kind, 'self_harm');
  assertEquals((await triage([ok('groq', '{"label":"emergency"}')], 'x'))?.kind, 'urgent');
  assertEquals((await triage([ok('groq', '{"label":"none"}')], 'x'))?.kind, null);
  assertEquals(await triage([down('groq'), down('gemini')], 'x'), undefined);
  assertEquals(await triage([ok('groq', 'I cannot help')], 'x'), undefined);
});
