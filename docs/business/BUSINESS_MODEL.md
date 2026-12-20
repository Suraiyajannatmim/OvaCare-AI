# OvaCare AI — business model and financial sustainability

Prepared 20 December 2026. The workbook behind these numbers is [`OvaCare_Financial_Model.xlsx`](OvaCare_Financial_Model.xlsx). Every figure in it is formula-driven, and you can change the blue inputs.

> **Honesty note.** OvaCare has no paying users, no signed doctor partners and no organisational customers yet. User counts below are hypothetical scales, not traction. The *Sources* sheet lists only market facts that were checked online. Everything else is a labelled assumption.

## 1. Recommendation in one paragraph

Keep **Free (৳0)** and **Plus (৳199/month or ৳1,999/year)**. Add a third tier, **Care: ৳599/month or ৳5,990/year**, which includes **one 20-minute video/audio consultation per billing month**. Offer **pay-per-visit consultations at ৳600** to Free and Plus users. **Do not include a consultation in the ৳199 plan.** At a ৳400 doctor payout and 60% monthly redemption, a ৳199 plan with a consultation loses about **৳100 per subscriber per month** (Unit economics!C12). Care at ৳599 earns about **৳238 per subscriber per month** (46% contribution margin). It stays positive even if every subscriber uses the consultation and the payout is ৳400 (≈৳78).

## 2. Why three tiers

| Tier | Price | Who it is for | What it covers |
|---|---|---|---|
| Free | ৳0 | Everyone, including users who never pay | Cycle, symptoms, PCOS screening, report scanning with verification, basic explanations, medicine checker, doctor finder, 8 AI messages/day, emergency guidance, full record access |
| Plus | ৳199/mo · ৳1,999/yr | Self-managers who want deeper insight | Detailed AI report explanations, lab comparisons, 90-day analytics, AI meal plans, downloadable visit summaries, 30 AI messages/day, pay-per-visit consultations |
| Care | ৳599/mo · ৳5,990/yr | Women who want a doctor in the loop every month (common with PCOS) | Everything in Plus, plus 1 included consultation per billing month, simulated appointment management, selected fictional report references, follow-up planning, 30 AI messages/day (same enforced limit as Plus) |

Safety information, emergency guidance and access to or export of personal health records are never paywalled.

**Market reference points (checked online, see the Sources sheet):**
- DocTime sells monthly plans from about ৳175 that bundle GP consultations with a specialist discount.
- One DocTime gynaecologist lists ৳700 per consultation, including VAT.
- Dhaka gynaecology chamber fees on Daktar Achen are mostly ৳500–৳1,000.
- Praava's annual memberships have ranged from ৳4,500 to ৳28,000.

Care at ৳599/month sits just above one specialist visit's price and adds continuous tracking. It is less than a monthly chamber visit plus travel.

## 3. Unit economics per subscriber (monthly billing, BDT)

| | Plus | Care (60% redemption) | Care (100% redemption) |
|---|---|---|---|
| Price incl. VAT | 199 | 599 | 599 |
| Net of 15% VAT* | 173 | 521 | 521 |
| Gateway fee (2.5%) | 5 | 15 | 15 |
| AI + OCR | 12 | 18 | 18 |
| Support | 10 | 10 | 10 |
| Doctor payout (৳400) | 0 | 240 | 400 |
| **Contribution** | **146 (84%)** | **238 (46%)** | **78 (15%)** |

*VAT applicability and rate need a tax adviser's confirmation. The model uses an input cell for it.

**Sensitivity** (Sensitivity sheet): Care contribution turns negative only in two cases. One is a ৳700 payout with redemption above 65%. The other is a ৳600 payout with redemption near 80%. To hold a 50% margin at a ৳400 payout and 60% redemption, Care would need to be priced at about ৳654/month. ৳599 is a deliberate launch price; ৳649 is the fallback if redemption runs high.

**Design rules that keep Care healthy:**
- Credits do not roll over.
- Late cancellations (under 12 hours) consume the credit.
- The consultation is a 20-minute partner-doctor slot, not an on-demand specialist.
- Extra visits are paid separately.

## 4. Scenarios (monthly, steady state, Scenarios sheet)

| Expected case | 1k users | 10k | 50k | 100k |
|---|---|---|---|---|
| Plus / Care subscribers | 35 / 10 | 350 / 100 | 1,750 / 500 | 3,500 / 1,000 |
| Net revenue | ৳13.6k | ৳135.5k | ৳677.6k | ৳1.36M |
| Gross profit (after doctors, AI, hosting) | ৳1.1k | ৳46.1k | ৳245.7k | ৳491.4k |
| Gross margin | 8% | 34% | 36% | 36% |
| Operating result after team and replacement marketing | –৳150k | –৳416k | –৳1.02M | –৳1.63M |
| LTV / CAC | 5.0x | 5.0x | 5.0x | 5.0x |

The scenarios differ only in their assumptions:

| Assumption | Conservative | Expected | Optimistic |
|---|---|---|---|
| Conversion to Plus | 2% | 3.5% | 5% |
| Conversion to Care | 0.5% | 1% | 2% |
| Care redemption | 75% | 60% | 50% |
| CAC | ৳600 | ৳400 | ৳250 |
| Plus churn | 10% | 7% | 5% |

At 100k users, the operating loss is ৳1.97M per month in the conservative case and ৳1.12M in the optimistic case.

**What this means:**
- Consumer subscriptions cover variable costs from about 10k users.
- The CAC economics are healthy: LTV/CAC is 2–13x.
- Consumer subscriptions alone do not pay for a full clinical, compliance and engineering team. At the expected conversion rates, a consumer-only break-even needs about 430k registered users.

## 5. Path to break-even: organisational channels

The *Path to break-even* sheet layers proposed channels on top of the Expected consumer case. All of them are hypothetical.

- **Sponsored seats.** Universities, employers, garment-sector welfare programmes and NGOs pay ৳120 per seat per month for Plus-level access. At 100k users, about **19,700 seats** close the gap. That is, for example, 10 universities × 2,000 students. Seats are reported to sponsors only as anonymised, aggregate engagement data.
- **Diagnostic-centre partnerships.** Partner labs pay a disclosed referral commission (assumed ৳80) when a user books a test through OvaCare. Results flow back into the report scanner. This is never presented as a recommendation to test.
- **Clinic partnerships.** Partner clinics supply the consultation roster. OvaCare provides consented, read-only visit summaries.
- **Pay-per-visit** consultations give Free/Plus users a low-commitment entry point.
- **Annual billing** improves cash flow and retention (Care yearly = 2 months free).

**Never:** sell or share identifiable health data, run advertising based on health data, or let partners pay for ranking in the doctor list.

## 6. Doctor partnership and consultation operating model

1. **Supply.** Start with 4–6 BMDC-registered partner doctors: 2 gynaecology, 1 endocrinology, 1–2 general/women's health, and 1 nutritionist. Each offers fixed evening slots (17:00–21:00). The system already models 20-minute slots and a 14-day horizon.
2. **Onboarding and verification.** Collect the BMDC registration number and qualification certificates. Verify the registration against the council's public register. The medical lead signs it off.
   - In the database, `clinicians.verification_status` moves from `pending` to `verified`, with `verified_at` recorded. Only `verified` (or clearly labelled `demo`) clinicians are visible.
   - Re-verify every year. Doctors can be suspended at any time.
3. **Payout.** The doctor is paid a fixed ৳400 per included Care consultation (assumption to negotiate) and 75% of pay-per-visit fees. Completed visits and no-shows are payable; early cancellations are not.
   - The `consult_payout_summary` view aggregates the amount owed per doctor per month. Pay out monthly by bank or MFS.
4. **Quality and safety.**
   - Consultations follow the BMDC Telemedicine Guidelines (2020).
   - Doctors must escalate emergencies to in-person care.
   - Prescriptions are issued only by the doctor.
   - OvaCare's AI never writes the medical note.
   - Patients rate visits, and a medical lead reviews complaints.
5. **Data sharing.** The patient chooses which confirmed reports to share for each booking (`shared_report_ids`). The doctor sees only those reports and the visit summary. Private notes stay with the patient.
6. **Credit rules** (enforced in Postgres):
   - One included consultation per billing month, anchored on the activation date. Yearly Care also gets one per month.
   - Unused credits do not roll over.
   - Cancelling or rescheduling at least 12 hours ahead returns the credit. A later cancellation, or a no-show, consumes it.
   - A booking must start before the plan expires.
   - Unique indexes prevent double booking of a slot and double redemption of a credit.
7. **What is demo today.** Four fictional providers carry `is_demo = true` and visible "DEMO" labels. Bookings, payments and the visit summary are simulated. Real doctor onboarding, video calling (for example Jitsi/Daily/Agora) and payout transfers are not built yet.

## 7. Payments

Payments currently go through a database-flagged sandbox (`billing_config.demo_enabled`). No money moves.

For production:
- Integrate through an aggregator such as SSLCommerz. Its basic plan shows a ৳25,500 setup fee and 2.5% per transaction. A direct bKash merchant account needs Bangladesh Bank approval.
- Activate a plan or book a paid visit only after a server-verified IPN/validation call.
- Store the gateway transaction ID, and support refunds for early cancellations (`payment_status = 'refund_due'`).

## 8. Risks and what to validate next

| Risk | How to test it cheaply |
|---|---|
| Willingness to pay ৳599 | Landing-page price test plus 20 user interviews with women with PCOS. Offer a ৳1 first-month Care pilot to 50 users |
| Redemption above 70% | Pilot with 2 doctors and measure. The rules above cap the downside |
| Doctor supply in the evening | Sign two pilot doctors before launch. Reuse existing tele-consult rates as the anchor |
| Women's lower mobile internet access (GSMA 2024: 24% of women vs 40% of men) | Bangla-first UI, offline PWA, low data use, community health worker and sponsored-seat channels |
| Regulatory | See [docs/PRIVACY_SECURITY_REVIEW.md](../PRIVACY_SECURITY_REVIEW.md) |

## 9. Social impact framing (SDG 3.7)

- **Free tier.** Tracking, screening, verified report understanding and medicine safety stay free.
- **Sponsored seats.** They extend paid features to students and low-income women.
- **Fewer wasted visits.** The included consultation turns irregular, delayed care into a planned monthly check-in. The verified visit summary cuts repeat tests and wasted chamber visits.

**Release boundary:** Care and pay-per-visit are guest-only simulations in the competition release. No production database migration, live doctor access, or payment integration has been enabled. The proposed financial workbook is a scenario model; the 30-message limit supersedes any speculative 50-message entitlement.
