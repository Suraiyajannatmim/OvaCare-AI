// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.
// OvaCare AI — consultation credit and booking rules (pure). The Postgres functions in
// supabase/migrations/20261220120000_care_plan_consultations.sql implement the same rules
// server-side; the guest demo and tests use this module. Times are ISO strings / ms.
import { CONSULT_POLICY } from './pricing.js';

const H = 3600000;

/** Monthly credit window anchored on the subscription's activation date (yearly plans also get monthly credits). */
export function creditWindow(activatedAt, now = Date.now()) {
  const a = new Date(activatedAt), t = new Date(now);
  if (Number.isNaN(a.getTime()) || t < a) return null;
  let months = (t.getUTCFullYear() - a.getUTCFullYear()) * 12 + (t.getUTCMonth() - a.getUTCMonth());
  const at = (m) => { const d = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + m, 1, a.getUTCHours(), a.getUTCMinutes(), a.getUTCSeconds())); const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(a.getUTCDate(), last)); return d; };
  if (at(months) > t) months -= 1;
  return { start: at(months).toISOString(), end: at(months + 1).toISOString() };
}

/** Statuses that consume a credit. A cancellation ≥ freeCancelHours before the start restores it. */
export const CREDIT_CONSUMING = Object.freeze(['booked', 'completed', 'no_show', 'cancelled_late']);

export function entitlement({ plan, subscription, consultations = [], now = Date.now() }) {
  const active = plan === 'care' && subscription && new Date(subscription.expires_at).getTime() > now;
  if (!active) return { included: 0, used: 0, remaining: 0, window: null, renewsAt: null };
  const window = creditWindow(subscription.activated_at, now);
  const used = consultations.filter((c) => c.payment_type === 'credit' && CREDIT_CONSUMING.includes(c.status) && c.credit_cycle_start === window.start).length;
  const renewsAt = new Date(window.end).getTime() <= new Date(subscription.expires_at).getTime() ? window.end : null;
  return { included: 1, used, remaining: Math.max(0, 1 - used), window, renewsAt };
}

/** Validate a booking request. Returns {ok:true, paymentType} or {ok:false, error}. */
export function validateBooking({ slot, plan, subscription, consultations = [], useCredit, now = Date.now(), demoEnabled = true }) {
  if (!slot || slot.status !== 'open') return { ok: false, error: 'This time is no longer available. Choose another slot.' };
  const start = new Date(slot.starts_at).getTime();
  if (start - now < CONSULT_POLICY.minLeadMinutes * 60000) return { ok: false, error: 'Choose a time at least 1 hour from now.' };
  if (start - now > (CONSULT_POLICY.bookingHorizonDays + 1) * 24 * H) return { ok: false, error: 'You can book up to 14 days ahead.' };
  const clash = consultations.some((c) => c.status === 'booked' && Math.abs(new Date(c.starts_at).getTime() - start) < 30 * 60000);
  if (clash) return { ok: false, error: 'You already have a consultation at about this time.' };
  if (useCredit) {
    const e = entitlement({ plan, subscription, consultations, now });
    if (!e.included) return { ok: false, error: 'Included consultations are part of OvaCare Care.' };
    if (!e.remaining) return { ok: false, error: 'You have used this month’s included consultation. It renews on your next billing date.' };
    if (start >= new Date(subscription.expires_at).getTime()) return { ok: false, error: 'This time is after your Care plan ends. Choose an earlier time or renew.' };
    return { ok: true, paymentType: 'credit', creditCycleStart: e.window.start };
  }
  if (!demoEnabled) return { ok: false, error: 'Online payment is not available yet.' };
  return { ok: true, paymentType: 'pay_per_visit' };
}

/** Cancellation outcome: restored credit / no charge when early enough. */
export function cancellationOutcome(consultation, now = Date.now()) {
  if (consultation.status !== 'booked') return { ok: false, error: 'Only upcoming consultations can be cancelled.' };
  const hours = (new Date(consultation.starts_at).getTime() - now) / H;
  if (hours <= 0) return { ok: false, error: 'This consultation has already started.' };
  const early = hours >= CONSULT_POLICY.freeCancelHours;
  return { ok: true, status: early ? 'cancelled' : 'cancelled_late', creditRestored: consultation.payment_type === 'credit' && early, refundable: consultation.payment_type === 'pay_per_visit' && early };
}

export function canReschedule(consultation, now = Date.now()) {
  return consultation.status === 'booked' && (new Date(consultation.starts_at).getTime() - now) / H >= CONSULT_POLICY.freeCancelHours;
}
