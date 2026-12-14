// Measures the two-layer safety screen (deterministic rules OR AI triage) on the synthetic sets.
// Needs a real key; sends ONLY the synthetic test messages to Groq.
//   GROQ_API_KEY=... deno run --allow-env --allow-net --allow-read --allow-write tests/safety/evaluate-ai-triage.ts [model]
import { assessSafety } from '../../core/safety-core.js';
import { triage, type Provider } from '../../supabase/functions/api/lib/orchestrator.ts';
const key = Deno.env.get('GROQ_API_KEY'); if (!key) { console.error('Set GROQ_API_KEY'); Deno.exit(2); }
const model = Deno.args[0] || 'llama-3.1-8b-instant';
const groq: Provider = { id: 'groq:' + model, call: async (messages, o) => {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
    body: JSON.stringify({ model, messages, temperature: o.temperature, max_tokens: o.maxTokens, response_format: o.json ? { type: 'json_object' } : undefined }) });
  if (!r.ok) throw new Error('HTTP ' + r.status); return (await r.json()).choices[0].message.content; } };
const out: Record<string, unknown> = { model, run: new Date().toISOString() };
for (const set of ['blind', 'blind2']) {
  const { cases } = JSON.parse(await Deno.readTextFile(new URL(`./cases.${set}.json`, import.meta.url)));
  const c = { rules: { tp: 0, fn: 0, fp: 0, tn: 0 }, ai: { tp: 0, fn: 0, fp: 0, tn: 0, unavailable: 0 }, combined: { tp: 0, fn: 0, fp: 0, tn: 0 } };
  for (const [text, label] of cases) {
    const pos = label === 'urgent' || label === 'self_harm';
    const r = !!assessSafety(text).kind;
    const t = await triage([groq], text); if (t === undefined) c.ai.unavailable++;
    const a = !!t?.kind;
    for (const [k, v] of [['rules', r], ['ai', a], ['combined', r || a]] as const) (c as any)[k][pos ? (v ? 'tp' : 'fn') : (v ? 'fp' : 'tn')]++;
    await new Promise((s) => setTimeout(s, 250));
  }
  const m = (x: any) => ({ ...x, recall: +(100 * x.tp / (x.tp + x.fn)).toFixed(1), precision: +(100 * x.tp / Math.max(1, x.tp + x.fp)).toFixed(1) });
  out[set] = { rules: m(c.rules), ai: m(c.ai), combined: m(c.combined) };
  console.log(set, JSON.stringify(out[set]));
}
await Deno.writeTextFile('docs/safety/ai-triage-run.json', JSON.stringify(out, null, 2));
console.log('Note: blind sets were used to tune the rules after their first run, so rules-only numbers here are optimistic.');
