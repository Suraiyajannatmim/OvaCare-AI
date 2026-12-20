// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.
// OvaCare AI — single source of truth for plan pricing and entitlements shown in the app.
// Server-side enforcement lives in Postgres (billing_config + billing_state); these defaults mirror
// the migration so the guest demo, the subscription page, tests and the financial model agree.
// Change prices here AND in billing_config (or via the admin SQL in docs/BUSINESS_MODEL.md).
export const PRICING_VERSION = 'pricing-2026-12-20.1';

export const PLANS = Object.freeze({
  free: { id: 'free', name: 'OvaCare Free', monthly: 0, yearly: 0, chatPerDay: 8, consultCredits: 0,
    tagline: 'Everyday tracking and safety tools, always free.',
    features: ['Cycle, symptom and mood tracking', 'PCOS symptom screening', 'Report scanning with your own verification', 'Report meanings and next steps', 'Up to 3 basic AI report explanations a day', 'Medicine & supplement checker', 'Doctor finder', '8 AI Guide messages a day', 'Emergency guidance and full access to your records'] },
  plus: { id: 'plus', name: 'OvaCare Plus', monthly: 199, yearly: 1999, chatPerDay: 30, consultCredits: 0,
    tagline: 'Deeper insight from your own records.',
    features: ['Everything in Free', 'Detailed AI report explanations', 'Lab history comparisons and 90-day analytics', 'Personalised AI meal plans', 'Downloadable doctor visit summaries and expiring share links', '30 AI Guide messages a day', 'Pay-per-visit doctor consultations'] },
  care: { id: 'care', name: 'OvaCare Care', monthly: 599, yearly: 5990, chatPerDay: 30, consultCredits: 1,
    tagline: 'Plus, with a doctor consultation included every month.',
    features: ['Everything in Plus', '1 included video or audio consultation each billing month', 'Book, reschedule and cancel simulated consultations', 'Choose fictional report references to share', 'Appointment and follow-up planning', '30 AI Guide messages a day'] },
});

// Consultation policy. All times are enforced again on the server.
export const CONSULT_POLICY = Object.freeze({
  payPerVisitBDT: 600,          // Free/Plus price for one consultation (simulated payment in demo)
  minLeadMinutes: 60,           // book at least 1 hour ahead
  freeCancelHours: 12,          // cancel/reschedule ≥12h before → credit restored / no charge
  bookingHorizonDays: 14,
  noShowGraceMinutes: 15,
});

export const yearlySaving = (plan) => Math.max(0, PLANS[plan].monthly * 12 - PLANS[plan].yearly);
export const priceLabel = (bdt) => '৳' + Number(bdt).toLocaleString('en-US');
