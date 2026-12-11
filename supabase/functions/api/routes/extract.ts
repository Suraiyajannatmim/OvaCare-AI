import { encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { admin, audit, fail, hasConsent, HttpError, json, quota, readJson, requireUser, userPlan, UUID_RE, corsHeaders } from '../lib/http.ts';
import { geminiGenerate, groqChat, parseModelJson, ProviderError, selectModels, type Attempt } from '../lib/ai.ts';
import { applyConsensus, EXTRACTION_SYSTEM, toRows, validateExtraction, type RawExtraction, type ValueRow } from '../lib/extraction.ts';

const MAX_BODY = 14 * 1024 * 1024;
const MAX_INLINE_FILE = 9 * 1024 * 1024;

export async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return fail(req, 405, 'method_not_allowed');
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  const userId = auth.user.id;
  const db = admin();
  let runId: string | null = null;
  let reportId: string | null = null;

  try {
    const body = await readJson(req, MAX_BODY);
    const versionId = String(body.version_id || '');
    if (!UUID_RE.test(versionId)) return fail(req, 400, 'invalid_version');

    const pageTexts: string[] | null = Array.isArray(body.page_texts)
      ? body.page_texts.slice(0, 20).map((t: unknown) => String(t ?? '').slice(0, 20000)) : null;
    const pageImages: { mime: string; data: string }[] = Array.isArray(body.page_images)
      ? body.page_images.slice(0, 6).filter((p: any) => p && ['image/jpeg', 'image/png', 'image/webp'].includes(p.mime) && typeof p.data === 'string' && p.data.length < 2_800_000 && /^[A-Za-z0-9+/=]+$/.test(p.data.slice(0, 200)))
      : [];

    const { data: version } = await db.from('report_versions').select('*').eq('id', versionId).eq('user_id', userId).maybeSingle();
    if (!version) return fail(req, 404, 'version_not_found');
    const { data: report } = await db.from('reports').select('*').eq('id', version.report_id).maybeSingle();
    if (!report || report.current_version_id !== versionId) return fail(req, 409, 'not_current_version');
    if (report.status === 'verified') return fail(req, 409, 'report_verified', 'This report has already been verified. Upload a new copy to read it again.');
    if (report.status === 'extracting') return fail(req, 409, 'scan_in_progress', 'A scan is already running. Refresh the report after it finishes.');

    if (!(await hasConsent(userId, 'ai_report_processing'))) {
      return fail(req, 403, 'consent_required', 'AI report processing is turned off. You can enable it or process the report on this device.');
    }
    if (!(await quota(userId, 'extract', await userPlan(userId)))) {
      return fail(req, 429, 'quota_exceeded', 'Daily AI scan limit reached. You can still enter values manually or use on-device reading.');
    }

    const { data: claimed, error: claimError } = await db.from('reports').update({ status: 'extracting' }).eq('id', report.id).eq('user_id', userId).eq('current_version_id', versionId).in('status', ['uploaded','failed','needs_review','rejected']).select('id').maybeSingle();
    if (claimError || !claimed) return fail(req, 409, 'scan_in_progress', 'The report changed or another scan is running. Refresh the report.');
    reportId = report.id;
    const t0 = Date.now();
    const { data: run, error: runError } = await db.from('extraction_runs').insert({
      report_version_id: versionId, user_id: userId, method: 'gemini', status: 'running',
    }).select('id').single();
    if (runError || !run?.id) throw new HttpError(500, 'scan_start_failed', 'Could not start the scanner. Try again.');
    runId = run.id;

    let fileB64: string | null = null;
    if (version.file_size <= MAX_INLINE_FILE) {
      const { data: blob, error } = await db.storage.from('reports').download(version.storage_path);
      if (!error && blob) fileB64 = encodeBase64(new Uint8Array(await blob.arrayBuffer()));
      else if (!pageImages.length && !(pageTexts && pageTexts.join('').trim())) {
        throw new HttpError(404, 'file_missing', 'The original file could not be read. Please upload it again.');
      }
    }

    const sel = await selectModels();
    const attempts: Attempt[] = [];
    const textLayer = pageTexts && pageTexts.join('').trim().length > 80
      ? pageTexts.map((t, i) => `--- PAGE ${i + 1} ---\n${t}`).join('\n').slice(0, 60000) : null;
    const pageCount = version.page_count || Math.max(pageTexts?.length || 0, pageImages.length, 1);
    const userText = `Transcribe this medical report into the JSON format. Pages: ${pageCount}.` +
      (textLayer ? `\nThe embedded PDF text layer is included below to help with exact characters; the column order in it may be scrambled, so use the document image/layout to pair names with values.\n<pdf_text_layer>\n${textLayer}\n</pdf_text_layer>` : '');

    type Plan = { method: string; model: string; run: () => Promise<string> };
    const plans: Plan[] = [];
    if (sel.gemini.model) {
      const parts: any[] = [];
      if (fileB64) parts.push({ inline_data: { mime_type: version.mime_type, data: fileB64 } });
      else for (const p of pageImages) parts.push({ inline_data: { mime_type: p.mime, data: p.data } });
      if (parts.length) {
        parts.push({ text: userText });
        const m = sel.gemini.model;
        plans.push({ method: 'gemini', model: m, run: () => geminiGenerate(m, { system: EXTRACTION_SYSTEM, parts, json: true, timeoutMs: 75000 }) });
      }
    }
    if (sel.groq.vision) {
      const imgs = pageImages.length ? pageImages
        : (fileB64 && version.mime_type !== 'application/pdf' && fileB64.length < 2_800_000 ? [{ mime: version.mime_type, data: fileB64 }] : []);
      if (imgs.length) {
        const m = sel.groq.vision;
        const content: any[] = [{ type: 'text', text: userText }, ...imgs.slice(0, 5).map((p) => ({ type: 'image_url', image_url: { url: `data:${p.mime};base64,${p.data}` } }))];
        plans.push({ method: 'groq_vision', model: m, run: () => groqChat(m, [{ role: 'system', content: EXTRACTION_SYSTEM }, { role: 'user', content }], { json: true, temperature: 0, maxTokens: 6000, timeoutMs: 60000 }) });
      }
    }
    if (sel.groq.chat && textLayer) {
      const m = sel.groq.chat;
      plans.push({ method: 'groq_text', model: m, run: () => groqChat(m, [
        { role: 'system', content: EXTRACTION_SYSTEM + '\nYou only have the text layer of a digital PDF. Pair names, values, units and ranges carefully; mark any doubtful pairing as uncertain.' },
        { role: 'user', content: userText },
      ], { json: true, temperature: 0, maxTokens: 6000, timeoutMs: 45000 }) });
    }
    const order = textLayer ? ['groq_text', 'gemini', 'groq_vision'] : ['gemini', 'groq_vision', 'groq_text'];
    plans.sort((a, b) => order.indexOf(a.method) - order.indexOf(b.method));
    if (body.prefer && typeof body.prefer === 'string') {
      plans.sort((a, b) => (a.method === body.prefer ? -1 : 0) - (b.method === body.prefer ? -1 : 0));
    }
    if (!plans.length) {
      await db.from('extraction_runs').update({ status: 'failed', error_code: 'no_provider_available', duration_ms: Date.now() - t0, attempts: sel.attempts }).eq('id', runId);
      await db.from('reports').update({ status: 'failed' }).eq('id', report.id);
      return fail(req, 503, 'no_provider_available', 'AI reading is not available right now. Use on-device reading or enter the values manually.');
    }

    type Outcome = { plan: Plan; ex?: RawExtraction; rows?: ValueRow[]; error?: string; status?: number; ms: number };
    const runPlan = async (plan: Plan): Promise<Outcome> => {
      const a0 = Date.now();
      try {
        const ex = validateExtraction(parseModelJson(await plan.run()));
        if (ex.document_type === 'not_medical' || ex.document_type === 'unreadable') return { plan, ex, error: ex.document_type, status: 200, ms: Date.now() - a0 };
        const { rows } = toRows(ex, pageTexts, pageCount);
        if (!rows.length) return { plan, ex, error: 'no_values', status: 200, ms: Date.now() - a0 };
        return { plan, ex, rows, ms: Date.now() - a0 };
      } catch (e) {
        const pe = e as ProviderError;
        return { plan, error: String(pe.message || e).slice(0, 200), status: pe.status ?? 0, ms: Date.now() - a0 };
      }
    };
    const record = (o: Outcome) => attempts.push({ provider: o.plan.method, model: o.plan.model, step: 'extract', ok: !!o.rows, status: o.status ?? 200, error: o.error, ms: o.ms });

    let chosen: Outcome | null = null;
    let consensus: { agreed: number; disagreed: number; with: string } | null = null;
    const visionPair = !textLayer && body.mode !== 'fast' ? plans.filter((p) => p.method === 'gemini' || p.method === 'groq_vision') : [];
    if (visionPair.length === 2) {
      const [a, b] = await Promise.all(visionPair.map(runPlan));
      record(a); record(b);
      if (a.rows && b.rows) {
        const c = applyConsensus(a.rows, b.rows);
        chosen = { ...a, rows: c.rows };
        consensus = { agreed: c.agreed, disagreed: c.disagreed, with: b.plan.model };
      } else chosen = a.rows ? a : b.rows ? b : null;
      if (!chosen && [a, b].some((o) => o.error === 'not_medical')) chosen = null;
    }
    if (!chosen && !attempts.some((a) => a.error === 'not_medical')) {
      for (const plan of plans) {
        if (visionPair.includes(plan)) continue;
        const o = await runPlan(plan);
        record(o);
        if (o.rows) { chosen = o; break; }
        if (o.error === 'not_medical') break;
      }
    }

    if (chosen?.rows && chosen.ex) {
      const { ex, rows, plan } = chosen;
      const { error: removeError } = await db.from('extracted_values').delete().eq('report_version_id', versionId).not('extraction_run_id', 'is', null).neq('user_status', 'added');
      if (removeError) throw new HttpError(500, 'save_failed', 'Could not replace the previous AI draft.');
      await db.from('extracted_values').update({ user_status: 'pending' }).eq('report_version_id', versionId).is('extraction_run_id', null);
      const { error: insErr } = await db.from('extracted_values').insert(rows.map((r) => ({
        ...r, report_version_id: versionId, user_id: userId, extraction_run_id: runId, user_status: 'pending',
      })));
      if (insErr) throw new HttpError(500, 'save_failed', 'Could not save extracted values.');
      const modelLabel = consensus ? `${plan.model} + ${consensus.with}` : plan.model;
      await db.from('extraction_runs').update({
        method: plan.method, model: modelLabel.slice(0, 120), status: 'succeeded', value_count: rows.length,
        duration_ms: Date.now() - t0, attempts,
      }).eq('id', runId);
      const patch: Record<string, unknown> = { status: 'needs_review' };
      if (!report.lab_name && ex.lab_name) patch.lab_name = ex.lab_name;
      if (!report.collection_date && ex.collection_date) patch.collection_date = ex.collection_date;
      if (!report.report_date && ex.report_date) patch.report_date = ex.report_date;
      if (report.category === 'other' && ex.category_guess !== 'other') patch.category = ex.category_guess;
      await db.from('reports').update(patch).eq('id', report.id);
      await audit(userId, 'report_extracted', { report_id: report.id, method: plan.method, values: rows.length, consensus: !!consensus });
      return json(req, {
        run_id: runId, method: plan.method, model: modelLabel, document_type: ex.document_type,
        value_count: rows.length, uncertain_count: rows.filter((r) => r.uncertain).length, consensus,
        warnings: ex.warnings, detected: { lab_name: ex.lab_name, collection_date: ex.collection_date, report_date: ex.report_date, category: ex.category_guess, date_needs_confirmation: ex.date_ambiguous },
        attempts: attempts.map((a) => ({ provider: a.provider, model: a.model, ok: a.ok, status: a.status, error: a.error, ms: a.ms })),
      });
    }

    const notMedical = attempts.some((a) => a.error === 'not_medical');
    await db.from('extraction_runs').update({ status: 'failed', error_code: notMedical ? 'not_medical' : 'all_providers_failed', duration_ms: Date.now() - t0, attempts }).eq('id', runId);
    await db.from('reports').update({ status: 'failed' }).eq('id', report.id);
    return fail(req, notMedical ? 422 : 502, notMedical ? 'not_medical' : 'extraction_failed',
      notMedical ? 'This file does not look like a medical report.' : 'Automatic reading failed. Try on-device reading or enter the values manually.',
      { attempts: attempts.map((a) => ({ provider: a.provider, ok: a.ok, status: a.status })) });
  } catch (e) {
    if (runId) await db.from('extraction_runs').update({ status: 'failed', error_code: (e as HttpError).code || 'internal' }).eq('id', runId);
    if (reportId) await db.from('reports').update({ status: 'failed' }).eq('id', reportId).eq('status', 'extracting');
    if (e instanceof HttpError) return fail(req, e.status, e.code, e.message);
    console.error('report-extract', String(e).slice(0, 200));
    return fail(req, 500, 'internal_error', 'Something went wrong while reading the report.');
  }
}
