# Post-competition roadmap (prioritised)

## Now (weeks 1–2): make the upgrade live safely
1. Apply migration `20261220120000` to a staging/branch Supabase project, deploy the Edge Function (`consult` route plus the billing change), and run `tests/db/cross-user-isolation.sql` and a synthetic signed-in walkthrough. Then promote.
2. Set `billing_config.free_chat_limit` to match the published 8/day (or change the copy).
3. Live-test the hardened Guide prompt with Gemini/Groq: medicine-safety prompts in English, Bangla and Banglish, with "is X safe with Y" and unknown-brand cases.
4. Full Bangla copy pass on older pages: reports, plan, analytics, account.

## Next (month 1–2): validate the business
5. Run a **Care pilot** with 2 BMDC-verified doctors and 30–50 users. Measure redemption, no-shows, NPS and willingness to pay ৳599.
6. Build doctor onboarding: a verification workflow (`pending → verified`), roster management, and a clinician view scoped to `shared_report_ids`.
7. Add video calls through a provider (Jitsi as a free/self-hosted start; Daily or Agora for reliability), with an audio-only fallback for low bandwidth.
8. Integrate payments through an aggregator (SSLCommerz sandbox). Handle IPN validation, refunds for early cancellations and receipts. Keep `demo_enabled` off in production.
9. Run one university or NGO sponsored-seat pilot to test the B2B assumption in the model.

## Later (quarter 2): depth and scale
10. Licensed medicine data source (DGDA register or a commercial database) to scale beyond the 25 hand-checked brands. Pharmacist review of the interaction rule set.
11. Pseudonymise text before AI calls. Decide on data residency. DPO role and records of processing (PDPO 2025).
12. Monthly health report (PDF) and weekly summary notifications (opt-in, no guilt-based nudges).
13. Medication reminders linked to the medicine checker, so users can add items from their list.
14. Multi-page PDF beyond 5 pages, and an image orientation and crop assistant.
15. Content-Security-Policy, rate limits on booking actions, and audit logs for consultation and payment changes.
16. Android release build and Play Store listing (privacy label, health-app policy).

## Explicitly not planned
- Selling or sharing identifiable health data.
- Health-data-driven advertising.
- AI diagnosis or AI-written prescriptions.
- Fertility "safe day" contraception features.
