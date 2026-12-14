// Reproducible AI cost model for OvaCare. Inputs: measured reply sizes (live DB, 14 Dec 2026),
// prompt sizes measured from the code, published prices. Prints per-action and per-user costs.
import { readFileSync } from 'node:fs';
import { retrieve, referenceBlock } from '../core/knowledge.js';
const FX = 124.74; // BDT per USD, Bangladesh Bank weighted average, 10 Dec 2026
const PRICE = { // USD per 1M tokens
  groq_120b: { in: 0.33, out: 0.71, src: 'Groq price change effective 1 Dec 2026 (PricingSaaS report)' },
  gemini_flash_lite: { in: 0.30, out: 2.50, src: 'Gemini 3.5 Flash-Lite list price, Dec 2026' },
};
const tok = (chars, bangla = false) => Math.ceil(chars / (bangla ? 2.2 : 4)); // conservative chars-per-token
const guide = readFileSync(new URL('../supabase/functions/api/routes/guide.ts', import.meta.url), 'utf8');
const sysChars = (guide.match(/function systemPrompt[\s\S]*?\n}\n/) || [''])[0].length; // upper bound: whole function source
const refChars = referenceBlock(retrieve('What foods help with PCOS and irregular periods?', 3)).length;
const ctxChars = 1500;          // consented health context (cap in buildContext ≈ several hundred tokens) — assumption
const userChars = 41, replyChars = 1240, replyP90 = 1938; // measured: live ai_messages averages
const reasoning = 600;          // assumed hidden reasoning tokens for gpt-oss-120b (billed as output)
const cost = (p, i, o) => (i * p.in + o * p.out) / 1e6;
const guideIn = tok(sysChars + refChars + ctxChars + userChars) + 400 /* recent turns */;
const guideOut = tok(replyChars) + reasoning, guideOutP90 = tok(replyP90, true) + reasoning;
const triageIn = 380, triageOut = 20 + 150;
const perGuide = cost(PRICE.groq_120b, guideIn, guideOut) + cost(PRICE.groq_120b, triageIn, triageOut);
const perGuideBn = cost(PRICE.groq_120b, guideIn, guideOutP90) + cost(PRICE.groq_120b, triageIn, triageOut);
const perExtract = cost(PRICE.groq_120b, 4200, 1800 + reasoning);     // text path; vision fallback costs more
const perExtractGemini = cost(PRICE.gemini_flash_lite, 3000, 1800);   // image page ≈ 1–2k tokens — assumption
const perExplain = cost(PRICE.groq_120b, 2600, 2400 + reasoning);     // measured: 6.3–6.9k chars output for 8 tests
const usd = (x) => '$' + x.toFixed(5), bdt = (x) => '৳' + (x * FX).toFixed(3);
const rows = [
  ['AI Guide message (EN, avg reply) incl. triage', perGuide],
  ['AI Guide message (Bangla, p90 reply) incl. triage', perGuideBn],
  ['Report extraction (text path, Groq)', perExtract],
  ['Report extraction (image, Gemini Flash-Lite)', perExtractGemini],
  ['Report explanation (8 tests)', perExplain],
];
console.log('Prompt tokens per Guide call ≈', guideIn, '| output ≈', guideOut, '(p90 Bangla', guideOutP90 + ')');
for (const [k, v] of rows) console.log(k.padEnd(52), usd(v).padStart(10), bdt(v).padStart(9));
// Monthly usage scenarios (assumptions, not measurements)
const scen = { Free: { guide: 3 * 20, extract: 1, explain: 0 }, Plus: { guide: 8 * 22, extract: 3, explain: 3 } };
for (const [k, s] of Object.entries(scen)) {
  const m = s.guide * perGuideBn + s.extract * perExtractGemini + s.explain * perExplain;
  console.log(`${k} heavy user / month: ${usd(m)} = ${bdt(m)}`);
}
console.log('Plus monthly price ৳199 =', usd(199 / FX), '| gross margin vs heavy-user AI cost ≈',
  (100 * (1 - (scen.Plus.guide * perGuideBn + 3 * perExtractGemini + 3 * perExplain) * FX / 199)).toFixed(1) + '%');
console.log('Sources:', Object.values(PRICE).map((p) => p.src).join('; '));
