// OvaCare AI — single Edge Function with routes:
//   POST /api/extract         structured report extraction (Gemini → Groq vision → Groq text)
//   POST /api/explain         educational explanation of VERIFIED values
//   POST /api/guide           AI Health Guide with consent-controlled context
//   GET|POST /api/status      provider/model discovery and live probe results
//   POST /api/account-delete  permanent account deletion
//   POST /api/consult         doctor consultations and Care-plan credits
// verify_jwt is disabled at the gateway; every route authenticates the caller itself (lib/http.ts).
import { corsHeaders, fail } from './lib/http.ts';
import { handle as extract } from './routes/extract.ts';
import { handle as explain, handlePreview as previewAnalysis } from './routes/explain.ts';
import { handle as guide } from './routes/guide.ts';
import { handle as status } from './routes/status.ts';
import { handle as accountDelete } from './routes/account-delete.ts';

import { handle as mealPlan } from './routes/meal-plan.ts';

import { handle as push, dispatch as pushDispatch } from './routes/push.ts';
import { handle as billing, summary as healthSummary } from './routes/billing.ts';
import { handle as visitSummary } from './routes/visit-summary.ts';
import { handle as consult } from './routes/consult.ts';
const routes: Record<string, (req: Request) => Promise<Response>> = {
  extract, explain, 'preview-analysis': previewAnalysis, guide, status, 'account-delete': accountDelete, 'meal-plan': mealPlan, push, 'push-dispatch': pushDispatch, billing, 'health-summary': healthSummary, 'visit-summary': visitSummary, consult,
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  const name = path.split('/').pop() || '';
  const route = routes[name];
  if (!route) return fail(req, 404, 'not_found');
  return route(req);
});
