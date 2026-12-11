import { corsHeaders, fail, json, quota, readJson, requireUser, userPlan } from '../lib/http.ts';
import { selectModels } from '../lib/ai.ts';

export async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  let force = false;
  if (req.method === 'POST') {
    const body = await readJson(req, 1000).catch(() => ({}));
    force = body?.probe === true;
    if (force && !(await quota(auth.user.id, 'probe', await userPlan(auth.user.id)))) return fail(req, 429, 'quota_exceeded');
  }
  const sel = await selectModels(force);
  return json(req, {
    checked_at: sel.checked_at,
    gemini: { configured: sel.gemini.configured, working_model: sel.gemini.model, candidates: sel.gemini.candidates },
    groq: { configured: sel.groq.configured, chat_model: sel.groq.chat, vision_model: sel.groq.vision, chat_candidates: sel.groq.chatCandidates, vision_candidates: sel.groq.visionCandidates },
    attempts: sel.attempts,
    report_scanning: sel.gemini.model || sel.groq.vision ? 'ai' : 'on_device_only',
    guide: sel.groq.chat || sel.gemini.model ? 'ai' : 'unavailable',
  });
}
