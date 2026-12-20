import assert from 'node:assert/strict';
import { creditWindow, entitlement, validateBooking, cancellationOutcome, canReschedule } from '../core/consult-rules.js';
import { PLANS, yearlySaving } from '../core/pricing.js';

const H = 3600000, now = Date.parse('2026-12-20T10:00:00Z');
const sub = { activated_at: '2026-11-05T08:00:00Z', expires_at: '2027-01-05T08:00:00Z' };
// Credit windows follow the activation anniversary; month-end anchors are clamped.
assert.deepEqual(creditWindow(sub.activated_at, now), { start: '2026-12-05T08:00:00.000Z', end: '2027-01-05T08:00:00.000Z' });
assert.equal(creditWindow('2026-01-31T00:00:00Z', Date.parse('2026-02-28T12:00:00Z')).start, '2026-02-28T00:00:00.000Z');
assert.equal(creditWindow('2027-01-01T00:00:00Z', now), null);

const slot = (h, status = 'open') => ({ id: 's' + h, status, starts_at: new Date(now + h * H).toISOString() });
const e0 = entitlement({ plan: 'care', subscription: sub, consultations: [], now });
assert.equal(e0.remaining, 1); assert.equal(e0.renewsAt, '2027-01-05T08:00:00.000Z');
assert.equal(entitlement({ plan: 'plus', subscription: sub, now }).included, 0);
assert.equal(entitlement({ plan: 'care', subscription: { ...sub, expires_at: '2026-12-01T00:00:00Z' }, now }).included, 0);

// Booking with a credit.
const ok = validateBooking({ slot: slot(24), plan: 'care', subscription: sub, useCredit: true, now });
assert.equal(ok.ok, true); assert.equal(ok.paymentType, 'credit'); assert.equal(ok.creditCycleStart, '2026-12-05T08:00:00.000Z');
const booked = [{ id: 'c1', status: 'booked', payment_type: 'credit', credit_cycle_start: ok.creditCycleStart, starts_at: slot(24).starts_at }];
// Double redemption blocked; double booking at the same time blocked; taken slot blocked.
assert.match(validateBooking({ slot: slot(48), plan: 'care', subscription: sub, consultations: booked, useCredit: true, now }).error, /used this month/);
assert.match(validateBooking({ slot: slot(24), plan: 'care', subscription: sub, consultations: booked, useCredit: false, now }).error, /already have a consultation/);
assert.match(validateBooking({ slot: slot(30, 'booked'), plan: 'care', subscription: sub, useCredit: true, now }).error, /no longer available/);
// Lead time, horizon, plan eligibility, plan-expiry boundary.
assert.match(validateBooking({ slot: slot(0.5), plan: 'care', subscription: sub, useCredit: true, now }).error, /at least 1 hour/);
assert.match(validateBooking({ slot: slot(24 * 20), plan: 'care', subscription: sub, useCredit: true, now }).error, /14 days/);
assert.match(validateBooking({ slot: slot(24), plan: 'plus', subscription: sub, useCredit: true, now }).error, /part of OvaCare Care/);
assert.match(validateBooking({ slot: slot(24 * 14), plan: 'care', subscription: { ...sub, expires_at: new Date(now + 48 * H).toISOString() }, useCredit: true, now }).error, /after your Care plan ends/);
// Pay-per-visit for anyone, only when the (simulated) payment path is enabled.
assert.equal(validateBooking({ slot: slot(24), plan: 'free', useCredit: false, now }).paymentType, 'pay_per_visit');
assert.equal(validateBooking({ slot: slot(24), plan: 'free', useCredit: false, now, demoEnabled: false }).ok, false);
// Cancellation: early restores credit, late consumes it; started cannot be cancelled.
assert.deepEqual(cancellationOutcome(booked[0], now), { ok: true, status: 'cancelled', creditRestored: true, refundable: false });
const late = cancellationOutcome(booked[0], Date.parse(booked[0].starts_at) - 2 * H);
assert.equal(late.status, 'cancelled_late'); assert.equal(late.creditRestored, false);
assert.equal(cancellationOutcome(booked[0], Date.parse(booked[0].starts_at) + 60000).ok, false);
// After an early cancel the credit is available again; after a late cancel it is not.
assert.equal(entitlement({ plan: 'care', subscription: sub, consultations: [{ ...booked[0], status: 'cancelled' }], now }).remaining, 1);
assert.equal(entitlement({ plan: 'care', subscription: sub, consultations: [{ ...booked[0], status: 'cancelled_late' }], now }).remaining, 0);
assert.equal(entitlement({ plan: 'care', subscription: sub, consultations: [{ ...booked[0], status: 'no_show' }], now }).remaining, 0);
assert.equal(canReschedule(booked[0], now), true);
assert.equal(canReschedule(booked[0], Date.parse(booked[0].starts_at) - H), false);
// Pricing sanity.
assert.equal(yearlySaving('care'), 599 * 12 - 5990);
assert.ok(PLANS.care.monthly > PLANS.plus.monthly);
console.log('PASS consult-rules: credit windows, entitlement, double redemption/booking, lead time, horizon, plan expiry, pay-per-visit, early/late cancellation, reschedule window.');
