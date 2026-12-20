// POST /api/consult — doctor consultations with Care-plan credits.
// Every rule (eligibility, credits, double booking/redemption, cancellation windows) is enforced in
// Postgres functions from migration 20261220120000_care_plan_consultations.sql; this route only
// authenticates, validates input shapes and maps errors to safe messages.
import { admin, billingState, fail, json, readJson, requireUser, UUID_RE } from '../lib/http.ts';

const SAFE: Record<string, string> = {
  'Slot unavailable': 'This time is no longer available. Choose another slot.',
  'Too soon': 'Choose a time at least 1 hour from now.',
  'Too far ahead': 'You can book up to 14 days ahead.',
  'Clinician unavailable': 'This clinician is not taking bookings right now.',
  'Invalid mode': 'Choose video or audio.',
  'Overlapping booking': 'You already have a consultation at about this time.',
  'Invalid shared report': 'Only your own confirmed reports can be shared.',
  'Care plan required': 'Included consultations are part of OvaCare Care.',
  'No credit remaining': 'You have used this month’s included consultation.',
  'After plan end': 'This time is after your Care plan ends.',
  'Payment unavailable': 'Online payment is not available yet.',
  'Not cancellable': 'Only your upcoming consultations can be cancelled.',
  'Already started': 'This consultation has already started.',
  'Not reschedulable': 'Only upcoming consultations can be rescheduled.',
  'Too late to reschedule': 'Rescheduling closes 12 hours before the appointment.',
  'Invalid time': 'Choose a time between 1 hour and 14 days from now.',
  'Not a demo booking': 'Only demo bookings can be completed this way.',
  'Demo disabled': 'Demo mode is disabled.',
};

export async function handle(req: Request) {
  if (req.method !== 'POST') return fail(req, 405, 'method_not_allowed');
  const auth = await requireUser(req); if (auth instanceof Response) return auth;
  const uid = auth.user.id, db = admin();
  try {
    const b = await readJson(req, 6000); const action = b.action || 'list';
    if (action === 'providers') {
      await db.rpc('consult_seed_demo_slots');
      const [cl, sl] = await Promise.all([
        db.from('clinicians').select('id,display_name,specialty,qualifications,registration_body,registration_no,verification_status,is_demo,languages,modes,fee_bdt,bio').eq('active', true).in('verification_status', ['demo', 'verified']).order('specialty'),
        db.from('clinician_slots').select('id,clinician_id,starts_at,ends_at').eq('status', 'open').gte('starts_at', new Date(Date.now() + 3600000).toISOString()).lte('starts_at', new Date(Date.now() + 15 * 86400000).toISOString()).order('starts_at').limit(2000),
      ]);
      if (cl.error || sl.error) return fail(req, 500, 'providers_unavailable');
      return json(req, { clinicians: cl.data, slots: sl.data, billing: await billingState(uid) });
    }
    if (action === 'list') {
      const { data, error } = await db.from('consultations').select('id,clinician_id,starts_at,mode,status,payment_type,payment_status,fee_bdt,concern,shared_report_ids,private_notes,visit_summary,is_demo,created_at,cancelled_at').eq('user_id', uid).order('starts_at', { ascending: false }).limit(100);
      if (error) return fail(req, 500, 'consultations_unavailable');
      return json(req, { consultations: data, billing: await billingState(uid) });
    }
    let rpc = '', args: Record<string, unknown> = { p_user: uid };
    if (action === 'book') {
      if (!UUID_RE.test(String(b.slot_id)) || !['video', 'audio'].includes(b.mode)) return fail(req, 400, 'invalid_booking');
      const share = Array.isArray(b.share_report_ids) ? b.share_report_ids.slice(0, 10).map(String) : [];
      if (share.some((x: string) => !UUID_RE.test(x))) return fail(req, 400, 'invalid_share');
      rpc = 'consult_book'; Object.assign(args, { p_slot: b.slot_id, p_mode: b.mode, p_use_credit: b.use_credit === true, p_concern: typeof b.concern === 'string' ? b.concern.slice(0, 500) : null, p_share: share });
    } else if (action === 'cancel' && UUID_RE.test(String(b.id))) { rpc = 'consult_cancel'; args.p_id = b.id; }
    else if (action === 'reschedule' && UUID_RE.test(String(b.id)) && UUID_RE.test(String(b.slot_id))) { rpc = 'consult_reschedule'; Object.assign(args, { p_id: b.id, p_slot: b.slot_id }); }
    else if (action === 'demo_complete' && UUID_RE.test(String(b.id))) { rpc = 'consult_demo_complete'; args.p_id = b.id; }
    else return fail(req, 400, 'invalid_action');
    const { data, error } = await db.rpc(rpc, args);
    if (error) return fail(req, 409, 'consult_action_failed', SAFE[error.message] || 'This booking change could not be completed. Refresh and try again.');
    return json(req, { result: data, billing: await billingState(uid) });
  } catch { return fail(req, 500, 'consult_unavailable', 'Consultation booking is unavailable. Your health records remain accessible.'); }
}
