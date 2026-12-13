import { admin } from './http.ts';

export type Attempt = { provider: string; model?: string; step: string; ok: boolean; status?: number; error?: string; detail?: string; ms: number };

export class ProviderError extends Error {
  constructor(public provider: string, public status: number, public code: string, detail?: string) {
    super(`${provider}:${code}:${status}${detail ? ' ' + detail : ''}`);
  }
}

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const GROQ_BASE = 'https://api.groq.com/openai/v1';
const PROBE_PNG = 'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAS0lEQVR42u3PMQ0AAAwDoPo33UrYvQQckD4XAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAYHLAMpT0sIcNbcEAAAAAElFTkSuQmCC';

function scrub(s: string): string {
  return s.replace(/key=[A-Za-z0-9_\-]+/g, 'key=***').replace(/(AIza|gsk_)[A-Za-z0-9_\-]{8,}/g, '***').slice(0, 240);
}

async function httpJson(url: string, init: RequestInit, timeoutMs: number, retries = 1): Promise<{ status: number; body: any }> {
  let last: { status: number; body: any } | null = null;
  for (let i = 0; i <= retries; i++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal });
      const text = await res.text();
      let body: any = null;
      try { body = text ? JSON.parse(text) : null; } catch { body = { raw: text.slice(0, 500) }; }
      last = { status: res.status, body };
      if (![429, 500, 502, 503].includes(res.status) || i === retries) return last;
      const retryAfter = res.headers.get('retry-after');
      const delay = retryAfter ? (/^\d+(?:\.\d+)?$/.test(retryAfter) ? Number(retryAfter) * 1000 :
        Date.parse(retryAfter) - Date.now()) : 0;
      if (delay > 3000) return last;
      await new Promise((r) => setTimeout(r, delay > 0 ? delay : 900 * (i + 1)));
    } catch (e) {
      const aborted = (e as Error).name === 'AbortError';
      last = { status: aborted ? 504 : 599, body: { error: { message: aborted ? 'timeout' : scrub(String(e)) } } };
      if (aborted || i === retries) return last;
    } finally {
      clearTimeout(timer);
    }
  }
  return last!;
}

function errMessage(body: any): string {
  return scrub(String(body?.error?.message || body?.error || body?.raw || 'unknown_error'));
}

export function geminiConfigured() { return !!Deno.env.get('GEMINI_API_KEY'); }
function gemKey() { return Deno.env.get('GEMINI_API_KEY') || ''; }

export async function listGeminiModels(attempts: Attempt[]): Promise<{ name: string; methods: string[] }[]> {
  const t0 = Date.now();
  const out: { name: string; methods: string[] }[] = [];
  let pageToken = '';
  for (let page = 0; page < 5; page++) {
    const url = `${GEMINI_BASE}/models?pageSize=200${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const { status, body } = await httpJson(url, { headers: { 'x-goog-api-key': gemKey() } }, 15000);
    if (status !== 200) {
      attempts.push({ provider: 'gemini', step: 'list_models', ok: false, status, error: errMessage(body), ms: Date.now() - t0 });
      throw new ProviderError('gemini', status, 'list_models_failed', errMessage(body));
    }
    for (const m of body?.models || []) out.push({ name: String(m.name || '').replace(/^models\//, ''), methods: m.supportedGenerationMethods || [] });
    pageToken = body?.nextPageToken || '';
    if (!pageToken) break;
  }
  const gen = out.filter((m) => m.methods.includes('generateContent') && m.name.startsWith('gemini')).map((m) => m.name);
  attempts.push({ provider: 'gemini', step: 'list_models', ok: true, status: 200, ms: Date.now() - t0, detail: `${out.length} models; generateContent: ${gen.join(', ')}`.slice(0, 900) });
  return out;
}

const GEMINI_EXCLUDE = /(image|tts|audio|live|embedding|aqa|veo|imagen|native|learnlm|robotics|computer-use|thinking|deep-research)/;

export function rankGemini(models: { name: string; methods: string[] }[]): string[] {
  const usable = models.filter((m) => m.methods.includes('generateContent') && /^gemini/.test(m.name) && !GEMINI_EXCLUDE.test(m.name)).map((m) => m.name);
  const scored = usable.map((n) => {
    const m = n.match(/^gemini-(\d+(?:\.\d+)?)-(flash|pro)(-lite)?(.*)$/);
    if (!m) return { n, s: /latest/.test(n) ? (/lite/.test(n) ? 5 : 6) : -1 };
    const ver = parseFloat(m[1]);
    const tier = m[2] === 'flash' ? (m[3] ? 20 : 30) : 8;
    const rest = m[4] || '';
    const preview = /(preview|exp)/.test(rest) ? -60 : 0;
    const pinned = /^-\d{3}$/.test(rest) ? -1 : 0;
    return { n, s: ver * 100 + tier + preview + pinned };
  }).filter((x) => x.s >= 0);
  scored.sort((a, b) => b.s - a.s);
  return scored.map((x) => x.n);
}

function geminiThinking(model: string): Record<string, unknown> | null {
  if (/^gemini-(3|4)/.test(model)) return { thinkingLevel: 'low' };
  if (/^gemini-2\.5-flash/.test(model)) return { thinkingBudget: 0 };
  return null;
}

export async function geminiGenerate(model: string, opts: {
  system?: string; parts: any[]; json?: boolean; temperature?: number; maxTokens?: number; timeoutMs?: number; retries?: number;
}): Promise<string> {
  const make = (withThinking: boolean) => {
    const think = withThinking ? geminiThinking(model) : null;
    const body: any = {
      contents: [{ role: 'user', parts: opts.parts }],
      generationConfig: {
        temperature: opts.temperature ?? 0,
        maxOutputTokens: opts.maxTokens ?? 8192,
        ...(opts.json ? { responseMimeType: 'application/json' } : {}),
        ...(think ? { thinkingConfig: think } : {}),
      },
      safetySettings: [
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
      ],
    };
    if (opts.system) body.systemInstruction = { parts: [{ text: opts.system }] };
    return body;
  };
  const call = (b: any) => httpJson(`${GEMINI_BASE}/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: { 'x-goog-api-key': gemKey(), 'Content-Type': 'application/json' }, body: JSON.stringify(b),
  }, opts.timeoutMs ?? 60000, opts.retries ?? 1);
  let { status, body: res } = await call(make(true));
  if (status === 400 && /thinking/i.test(errMessage(res))) ({ status, body: res } = await call(make(false)));
  if (status !== 200) throw new ProviderError('gemini', status, 'generate_failed', errMessage(res));
  if (res?.promptFeedback?.blockReason) throw new ProviderError('gemini', 200, 'blocked', res.promptFeedback.blockReason);
  const cand = res?.candidates?.[0];
  const text = (cand?.content?.parts || []).filter((p: any) => !p.thought).map((p: any) => p.text || '').join('');
  if (!text) throw new ProviderError('gemini', 200, 'empty_response', cand?.finishReason || '');
  return text;
}

export function groqConfigured() { return !!Deno.env.get('GROQ_API_KEY'); }
function groqKey() { return Deno.env.get('GROQ_API_KEY') || ''; }

export async function listGroqModels(attempts: Attempt[]): Promise<string[]> {
  const t0 = Date.now();
  const { status, body } = await httpJson(`${GROQ_BASE}/models`, { headers: { Authorization: `Bearer ${groqKey()}` } }, 15000);
  if (status !== 200) {
    attempts.push({ provider: 'groq', step: 'list_models', ok: false, status, error: errMessage(body), ms: Date.now() - t0 });
    throw new ProviderError('groq', status, 'list_models_failed', errMessage(body));
  }
  const ids = (body?.data || []).filter((m: any) => m.active !== false).map((m: any) => String(m.id));
  attempts.push({ provider: 'groq', step: 'list_models', ok: true, status, ms: Date.now() - t0, detail: ids.join(', ').slice(0, 900) });
  return ids;
}

const NON_TEXT = /(guard|whisper|tts|prompt|safeguard|compound|orpheus|playai|distil)/;
const GROQ_CHAT_RANK = ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'moonshotai/kimi-k2-instruct-0905', 'moonshotai/kimi-k2-instruct',
  'meta-llama/llama-4-maverick-17b-128e-instruct', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant'];
const GROQ_VISION_HINTS = [/llama-4-maverick/, /llama-4-scout/, /vision/, /-vl/, /qwen3\.\d/, /gemma-?3/];

export function rankGroqChat(ids: string[]): string[] {
  const r = GROQ_CHAT_RANK.filter((id) => ids.includes(id));
  for (const id of ids) if (/(llama|gpt-oss|qwen|kimi|gemma|mistral|deepseek)/.test(id) && !NON_TEXT.test(id) && !r.includes(id)) r.push(id);
  return r;
}
export function rankGroqVision(ids: string[]): string[] {
  const r: string[] = [];
  for (const re of GROQ_VISION_HINTS) for (const id of ids) if (re.test(id) && !NON_TEXT.test(id) && !r.includes(id)) r.push(id);
  return r;
}

export async function groqChat(model: string, messages: any[], opts: { json?: boolean; temperature?: number; maxTokens?: number; timeoutMs?: number; retries?: number } = {}): Promise<string> {
  const payload: any = {
    model,
    messages,
    temperature: opts.temperature ?? 0.2,
    max_completion_tokens: opts.maxTokens ?? 2048,
  };
  if (opts.json) payload.response_format = { type: 'json_object' };
  if (model.startsWith('openai/gpt-oss')) payload.reasoning_effort = 'low';
  if (/qwen3/.test(model)) payload.reasoning_format = 'hidden';
  const { status, body } = await httpJson(`${GROQ_BASE}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${groqKey()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }, opts.timeoutMs ?? 45000, opts.retries ?? 1);
  if (status !== 200) throw new ProviderError('groq', status, 'generate_failed', errMessage(body));
  const text = body?.choices?.[0]?.message?.content || '';
  if (!text) throw new ProviderError('groq', 200, 'empty_response', body?.choices?.[0]?.finish_reason || '');
  return text;
}

export type Selection = {
  gemini: { configured: boolean; model: string | null; candidates: string[]; fallbacks?: string[] };
  groq: { configured: boolean; chat: string | null; vision: string | null; chatCandidates: string[]; visionCandidates: string[] };
  checked_at: string;
  attempts: Attempt[];
};

async function probe(provider: 'gemini' | 'groq' | 'groq_vision', model: string, attempts: Attempt[]): Promise<boolean> {
  const t0 = Date.now();
  const ask = 'Reply with exactly this JSON: {"ok":true}';
  try {
    let out: string;
    if (provider === 'gemini') {
      out = await geminiGenerate(model, { parts: [{ inline_data: { mime_type: 'image/png', data: PROBE_PNG } }, { text: ask }], json: true, maxTokens: 512, timeoutMs: 25000 });
    } else if (provider === 'groq') {
      out = await groqChat(model, [{ role: 'user', content: ask }], { json: true, maxTokens: 512, timeoutMs: 20000 });
    } else {
      out = await groqChat(model, [{ role: 'user', content: [{ type: 'text', text: ask }, { type: 'image_url', image_url: { url: `data:image/png;base64,${PROBE_PNG}` } }] }], { json: true, maxTokens: 512, timeoutMs: 25000 });
    }
    const ok = /"ok"\s*:\s*true/.test(out);
    attempts.push({ provider, model, step: provider === 'groq' ? 'probe_text' : 'probe_image', ok, status: 200, ms: Date.now() - t0, ...(ok ? {} : { error: 'unexpected_output: ' + scrub(out) }) });
    return ok;
  } catch (e) {
    const pe = e as ProviderError;
    attempts.push({ provider, model, step: provider === 'groq' ? 'probe_text' : 'probe_image', ok: false, status: pe.status, error: scrub(pe.message), ms: Date.now() - t0 });
    return false;
  }
}

export async function selectModels(force = false): Promise<Selection> {
  const db = admin();
  if (!force) {
    const { data } = await db.rpc('provider_state_get', { p_key: 'selection_v3' });
    if (data && (data as Selection).checked_at) {
      const cached = data as Selection;
      if (cached.gemini.configured === geminiConfigured() && cached.groq.configured === groqConfigured()) return cached;
    }
  }
  const attempts: Attempt[] = [];
  const sel: Selection = {
    gemini: { configured: geminiConfigured(), model: null, candidates: [] },
    groq: { configured: groqConfigured(), chat: null, vision: null, chatCandidates: [], visionCandidates: [] },
    checked_at: new Date().toISOString(),
    attempts,
  };

  const tasks: Promise<void>[] = [];
  if (sel.gemini.configured) tasks.push((async () => {
    let ranked: string[] = [];
    try { ranked = rankGemini(await listGeminiModels(attempts)); } catch { /* recorded */ }
    const envModel = Deno.env.get('GEMINI_MODEL')?.replace(/^models\//, '');
    if (envModel) ranked = [envModel, ...ranked.filter((m) => m !== envModel)];
    sel.gemini.candidates = ranked.slice(0, 8);
    const top = ranked.slice(0, 6);
    const results = await Promise.all(top.map(async (m) => {
      const t = Date.now();
      const ok = await probe('gemini', m, attempts);
      return { m, ok, ms: Date.now() - t };
    }));
    const working = results.filter((r) => r.ok);
    const quick = working.find((r) => r.ms < 12000);
    const pick = quick || working.sort((a, b) => a.ms - b.ms)[0];
    sel.gemini.model = pick?.m ?? null;
    sel.gemini.fallbacks = working.map((r) => r.m).filter((m) => m !== sel.gemini.model);
  })());
  if (sel.groq.configured) tasks.push((async () => {
    let ids: string[] = [];
    try { ids = await listGroqModels(attempts); } catch { /* recorded */ }
    let chat = rankGroqChat(ids);
    let vision = rankGroqVision(ids);
    const envChat = Deno.env.get('GROQ_CHAT_MODEL');
    const envVision = Deno.env.get('GROQ_VISION_MODEL');
    if (envChat) chat = [envChat, ...chat.filter((m) => m !== envChat)];
    if (envVision) vision = [envVision, ...vision.filter((m) => m !== envVision)];
    for (const id of chat) if (!vision.includes(id) && !/gpt-oss|llama-3\./.test(id)) vision.push(id);
    sel.groq.chatCandidates = chat.slice(0, 6);
    sel.groq.visionCandidates = vision.slice(0, 4);
    for (const m of chat.slice(0, 3)) if (await probe('groq', m, attempts)) { sel.groq.chat = m; break; }
    for (const m of vision.slice(0, 3)) if (await probe('groq_vision', m, attempts)) { sel.groq.vision = m; break; }
  })());
  await Promise.all(tasks);
  await db.rpc('provider_state_set', { p_key: 'selection_v3', p_value: sel });
  return sel;
}

export function parseModelJson(text: string): any {
  const t = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try { return JSON.parse(t); } catch { /* fall through */ }
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try { return JSON.parse(t.slice(start, end + 1)); } catch { /* fall through */ }
  }
  throw new ProviderError('parse', 200, 'invalid_json');
}
