# Privacy, security and trust review — 20 December 2026

Scope: repository `live-integration` at `360d07e` plus this branch. Checked by reading the code, applying all migrations to a local PostgreSQL 16 and running automated tests. **This is an engineering review, not a legal opinion or certification.** OvaCare does not claim regulatory compliance.

## Verified in this review
| Area | Finding | Evidence |
|---|---|---|
| Row-level security | Every `public` table has RLS enabled. `private.ai_usage` and `private.provider_state` have no RLS, but the `private` schema is not usable by `anon`/`authenticated`. | Local catalog query (`pg_tables.rowsecurity`, `has_schema_privilege`) |
| Security-definer functions callable by users | `create_report_version`, `mark_report_needs_review`, `verify_report_version` and `reject_extraction` all check `auth.uid()` | Catalog query; existing `tests/db/cross-user-isolation.sql` for the live project |
| New consultation data | Users read only their own rows and update only `private_notes`. Bookings go only through service-role functions. Other users' reports cannot be attached to a booking | `tests/db/consultations.test.sql` (passes) |
| Entitlements | Plus/Care gates are enforced server-side (`billing_state`). Credits and double redemption are enforced in SQL with unique indexes. Users cannot write `subscriptions` | Migration plus DB tests |
| Secrets | No API keys or service keys in the repository (pattern scan). The browser embeds only the Supabase **publishable** key. AI keys are Edge Function secrets | `git grep` scan; `.env.example` added |
| AI data flow | The medicine checker runs on the device and sends nothing to AI providers. The photo-quality check runs on the device. Report transcription needs an explicit `ai_report_processing` consent row. The Guide shares health context only per consented category | Code review |
| Report files | Private storage bucket; access through signed URLs; existing expiring and revocable share links | Existing migrations |
| Guest demo | Never uploads or stores personal files. Demo data is fictional and kept in memory | `tests/live-report-prechecks.mjs` |
| Account deletion and export | The existing flow re-checks the password and deletes stored documents. Export covers profile, logs, reports and consents | Existing code; not changed |

## Changes made in this branch
- The AI Guide system prompt now forbids calling any medicine or combination "safe", guessing unknown brand ingredients, or treating missing information as evidence of safety.
- The medicine checker can no longer produce a "safe" result. Unknown items force "Insufficient information".
- Duplicate-upload detection hashes the file on the device and compares hashes only within the user's own rows (RLS).

## Requires legal or clinical review before real launch
1. **Personal Data Protection Ordinance 2025 (Bangladesh).**
   - Cabinet-approved on 9 Oct 2025. News reports describe gazette notification. One law-firm note (Mahbub & Co.) says presidential promulgation was still awaited, so counsel should confirm its current status.
   - It treats health data as sensitive personal data needing explicit consent.
   - Law-firm commentary says "confidential and restricted" data must be stored in Bangladesh. **The Supabase project region and the AI providers (Gemini, Groq) process data outside Bangladesh.** Counsel must confirm the data classification, cross-border transfer rules and localisation needs.
2. **BMDC Telemedicine Guidelines (2020).** Doctor verification, prescribing limits, record keeping and emergency escalation for the consultation feature. The medical lead should own the consultation SOP.
3. **Consumer protection and payments.** Refund policy for early cancellation, subscription auto-renewal disclosure (currently no auto-renewal), price display including VAT, and gateway KYC. VAT treatment of digital health subscriptions needs tax advice.
4. **AI medical-device boundary.** Report explanations and the medicine screening are educational and decline to diagnose. Regulators may still view interaction screening as clinical decision support. Keep it rule-based and sourced, and have a pharmacist review the rule set.
5. **Brand data licensing.** Brand-to-ingredient listings were hand-checked against public MedEx/ePharma/MedEasy pages for 25 products. A licensed source (DGDA register or a commercial database) is needed to scale.

## Recommended next steps (not done)
- Region and data-residency decision. Pseudonymise text sent to AI providers (strip names, dates of birth and phone numbers before prompts).
- Rate limits on `/api/consult` booking actions. Audit-log rows for consultation and payment state changes.
- A clinician portal with separate auth and an access scope limited to `shared_report_ids` for each booking. Doctors have **no** data access today.
- A Content-Security-Policy. This branch adds `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY` and `Permissions-Policy` in `vercel.json`. A CSP needs an allow-list for esm.sh, jsdelivr (pdf.js) and Supabase, and must be tested on a preview deployment.
- A penetration test of storage signed-URL lifetimes and the share-link endpoint.
