> **Superseded on 20 December 2026** by [business/BUSINESS_MODEL.md](business/BUSINESS_MODEL.md) (three tiers including Care with a monthly consultation, plus a formula-driven workbook). This file is kept for history.

# OvaCare AI — Business model

Prepared 14 December 2026 for Aethermind 2026. **Measured** figures come from the live system or the code. **Sourced** figures link to their source. Everything else is marked **Assumption**. There are no customer interviews, signed partnerships or clinical validation behind this document, and none is claimed.

## 1. The problem we are paid to solve

- **Women's hormonal health goes unmanaged between visits.** PCOS (now also called PMOS) affects roughly 10–13% of women of reproductive age, and most are undiagnosed ([WHO](https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome)). It needs years of tracking: cycles, symptoms, metabolic tests and follow-up.
- **Patients pay out of pocket.**
  - Households paid **73% of health expenditure** directly in 2021 ([Bangladesh National Health Accounts via BSS, Jul 2024](https://www.bssnews.net/news/200361/print)).
  - A 2025 BIDS study puts out-of-pocket spending at **79.3%**, with about **65% of healthcare need unmet** in 2024 ([The Daily Star](https://online91.thedailystar.net/business/economy/news/65-healthcare-needs-unmet-out-pocket-costs-soar-bids-4170346)).
  - Every wasted visit or repeated test costs the patient directly.
- **The phone is the channel.**
  - 89.6% of people use a mobile phone, and 75.1% of households have a smartphone, but internet use is 59.2% ([BBS ICT survey, Apr–Jun 2026, via BSS](https://www.bssnews.net/special-stories/435476)).
  - Bangladesh had 95.3 million internet users at the end of 2026 ([DataReportal, Digital 2027](https://datareportal.com/reports/digital-2027-bangladesh)).
  - **Implications:** the product is mobile-first, Bangla-first, works offline for core safety, and must stay usable on low data.

## 2. Value proposition

| For | We provide | Why it is different |
|---|---|---|
| **Patients** | Cycle and symptom tracking, verified lab records, a PCOS/PMOS Evidence Profile, a grounded AI Guide, and a doctor-ready visit summary, in English, বাংলা and Banglish | Deterministic, guideline-cited observations instead of chatbot guesses. AI never confirms a medical value; the patient verifies it. Emergency screening is free and works offline. |
| **Doctors** | A one-page, patient-consented summary: cycle statistics, confirmed labs with dates and ranges, trends, missing tests and the patient's questions | Saves history-taking time in short consultations. Every number traces to a confirmed source. |
| **Diagnostic centres, clinics, universities, NGOs and employers** | A patient app that turns their reports and programmes into ongoing engagement | See the revenue streams below. |

## 3. Revenue streams

### 3.1 B2C freemium (live as a simulated checkout in the app)

| Plan | Price | What is included |
|---|---|---|
| **Free** | ৳0 | Tracking, safety screening and essential safety guidance, the PCOS/PMOS Evidence Profile, doctor finder, report reading with patient verification, local report meaning and next steps (no explanation-provider call), up to 3 basic AI report explanations/day, 8 AI Guide messages a day, raw data export |
| **Plus** | **৳199 a month**, or **৳1,999 a year** (16% off) | 30 AI Guide messages a day (fair use), detailed AI report explanation, personalised meal plans, 90-day analytics and lab comparison, Doctor Visit Summary PDF with the evidence section, and an expiring share link |

**Pricing rationale**
- Price sits below a typical private consultation fee. **Assumption:** most private gynaecology consultations in Dhaka cost more than ৳199; verify with local clinic price lists before quoting a specific figure.
- A useful visit-preparation workflow could reduce duplicated effort and improve continuity; any savings and willingness to pay must be measured in a pilot, not promised.
- Safety and evidence features stay free, which supports SDG 3 and SDG 5 and builds trust. Plus is sold on **depth and convenience**, not access to safety.
- Payment is **simulated** for the competition. bKash and Nagad wallets are the planned rails. No real gateway is integrated.

### 3.2 B2B2C channels (proposed, not yet piloted)

| Channel | Offer | Proposed price (**Assumption**) |
|---|---|---|
| **Diagnostic centres** | "Your report, explained": patients receive results in OvaCare with verification, plain-language explanation and trend tracking. The centre gets a branded patient channel and repeat-test reminders. | ৳8–15 per verified report digitised, or ৳5,000–15,000 a month per branch |
| **Gynaecology and endocrinology clinics** | Read-only consented patient summaries, a follow-up checklist, and a reminder workflow | ৳2,000–5,000 per doctor per month |
| **Universities and corporate wellness** | Plus seats for students and staff, plus anonymised aggregate engagement statistics (no individual data) | ৳40–80 per seat per month |
| **NGOs and donors** | Sponsored Plus seats for low-income users, and a Bangla community-health-worker mode | Grant-funded |

## 4. Unit economics (measured costs)

Reproduce with `node scripts/unit-economics.mjs`.

**Inputs**
- Live AI Guide replies average **1,240 characters** (90th percentile 1,938) across 20 assistant messages in the database on 14 December 2026.
- Prompt size is measured from the code: system prompt, three knowledge references and consented context.
- Prices:
  - Groq `gpt-oss-120b`: $0.33 input / $0.71 output per million tokens, after Groq's price increase effective 1 December 2026 ([PricingSaaS](https://pricingsaas.com/news/article/groq-raised-gpt-oss-120b-and-20b-token-prices)).
  - Gemini 3.5 Flash-Lite: $0.30 / $2.50 ([pricing summary](https://www.developersdigest.tech/models/gemini-3-5-flash-lite)).
- Exchange rate: ৳124.74 per USD (Bangladesh Bank, 10 December 2026).

| Action | AI cost |
|---|---|
| AI Guide message, including the safety triage call (English average) | ৳0.19 |
| AI Guide message (Bangla, long reply) | ৳0.24 |
| Report extraction, text path | ৳0.39 |
| Report extraction, image path | ৳0.67 |
| Report explanation (8 tests) | ৳0.37 |

| Monthly AI cost per user | Typical heavy use (**Assumption**) | Worst case at the fair-use cap |
|---|---|---|
| Free | ৳15 (60 messages, 1 report) | ≈ ৳57 (8 messages a day) |
| Plus | ৳45 (176 messages, 3 reports, 3 explanations) | ≈ ৳215 (30 messages a day) |

**Margin**
- AI gross margin on a heavy Plus user is about **77%**.
- Before this change, the limit of 100 messages a day let a single Plus user cost **৳717 a month**. Limits were reset to 8 and 30 on 14 December 2026 (migration `fair_use_ai_limits`).
- Deterministic features (safety rules, evidence engine, charts, visit summary) cost almost nothing per user. That is why they can be free.

**Other costs (Assumption, not measured)**
- Supabase Pro: about $25 a month.
- Vercel and the domain.
- Wallet fees: about 1.5–2% of revenue.

**Break-even.** At 5% Free-to-Plus conversion, each paying user covers 19 free users:
- ~৳199 × 0.98 after fees ≈ ৳195 of revenue.
- AI cost ≈ ৳45 (the paying user) + 19 × ~৳5 (typical free user, **Assumption**) ≈ ৳140.
- Result: positive but thin. **B2B channels could improve the margin**, if pilots demonstrate willingness to pay and delivery costs stay controlled. B2C is the proposed engagement channel; neither stream has demonstrated revenue.

## 5. Go-to-market (plan)

1. **Campus first.** Start at BRAC University and other Dhaka universities, which have a young, smartphone-heavy, PCOS-aware audience. Use free sign-ups and a sponsored Plus pilot.
2. **One diagnostic-centre pilot.** Bring report results into OvaCare, measure the verification rate and repeat-test bookings, then use the data to price stream 3.2.
3. **Doctor advocacy.** Give the Doctor Visit Summary to a small panel of gynaecologists, collect structured feedback, and iterate.
4. **Content.** Bangla PCOS/PMOS education built from the cited knowledge base, shared through community Facebook groups and campus channels.

## 6. Retention mechanics already built

- Daily check-ins and care tasks.
- Medication reminders with adherence tracking.
- Mood support actions.
- The Evidence Profile, which improves as more is logged, and its "missing information" list.
- Lab trends, which reward uploading the next report.
- Visit summaries, which create a reason to come back before each appointment.

## 7. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Medical harm from AI output | Rules-plus-AI safety screen, dose filter, verify-first records, no diagnosis, cited knowledge base, clinician review (planned) |
| AI price increases (Groq raised prices in December 2026) | Multi-provider failover; deterministic features first; caching; per-plan fair-use caps |
| Data protection | Row-level security on every table (16 live cross-user tests pass), consented context only, expiring revocable share links, data export and account deletion |
| Low willingness to pay | Free covers essential needs; B2B channels sponsor seats; yearly plan discount |
| Regulatory change for health apps in Bangladesh | Position as an education and records tool; no diagnosis or prescriptions; keep the audit trail |

## 8. SDG impact

- **SDG 3.7** (access to sexual and reproductive health information and services): Bangla education, free safety screening, and doctor-ready preparation.
- **SDG 5** (gender equality): women control their own records and what they share. The product addresses a condition that is under-diagnosed and stigmatised.
- **Measurable indicators to track after launch (proposed):**
  - Share of users with a cycle pattern flagged who later record a clinician visit.
  - Verification rate of uploaded reports.
  - Number of emergency screens shown.
  - Free-tier retention.

## 9. Final-round viability and sustainability update (20 December 2026)

**Product-to-business connection.** Report understanding now gives a combined result overview, result-specific meaning and conditional next steps in three languages. The core explanation is computed on-device from confirmed words, test codes and printed reference intervals; it makes no paid explanation-provider request. Unknown readings are left unresolved and the reference content still needs clinical review. This is the free value proposition; optional AI is explicit and quota-limited. Plus adds deeper AI analysis and longitudinal convenience; no emergency guidance or access to a person's own records should depend on paying.

**Pilot sequence (proposal, not traction):**

| Stage | Customer and measurable outcome | Commercial test |
|---|---|---|
| First 30 days | 30–50 consenting adult campus users using fictional or safely volunteered data after review; measure report comprehension, repeat use, and ability to prepare a question for a clinician | Interview willingness to pay for BDT 199 monthly; offer no real paid plan until validation and payment integration |
| Days 31–60 | One diagnostic centre or clinic and clinician-reviewed explanations; measure confirmed readings/total, explanation comprehension, visit-preparation time, safety review rate, cost per analyzed report | Test a nonbinding per-report or sponsored-seat offer; measure partner operating costs and willingness to renew |
| Days 61–90 | Only expand after safety, privacy, cost and trust review; measure retention and active-user conversion with consent | Test net revenue vs AI, hosting, support, acquisition and clinical-review cost |

Avoid counting synthetic test accounts as users, proposed clinics as partners, or simulated orders as revenue. Do not sell patient data. No clinician verification or demonstrated clinical benefit is claimed today.

### Clear financial sensitivity (BDT/month; illustrative, not forecast)

Assume 1,000 monthly active users, 199 monthly price, 2% payment fee, 45 AI cost per paid user, and 5 or 15 AI cost per free user. For simplicity no annual mix, B2B revenue, taxes or refunds. The base cost figures are prior estimates, not actual invoices for this release.

| Scenario | Paid share | Revenue | Fees | Paid AI | Free AI | Contribution before fixed costs |
|---|---:|---:|---:|---:|---:|---:|
| Base | 5% | 9,950 | 199 | 2,250 | 4,750 | 2,751 |
| Higher free usage | 5% | 9,950 | 199 | 2,250 | 14,250 | −6,749 |
| Improved conversion | 10% | 19,900 | 398 | 4,500 | 4,500 | 10,502 |

If fixed running costs were BDT 5,000/month (illustrative only; including hosting but **not** a verified complete cost budget), the base scenario would lose BDT 2,249/month. Under these assumptions, ~65 paid users out of 1,000 (6.5%) would cover those fixed costs and AI usage. At BDT 15 free AI cost, ~122 paid users (12.2%) would be needed. Staffing, marketing, clinical review, legal/compliance and infrastructure scaling may raise break-even. Track actual usage before deciding any cap or real payment launch.

**Sustainable operations:** use local explanations and cached references before optional AI calls; keep consent and rate limits; measure provider cost per completed report and per retained user; keep clinician review and emergency safeguards budgeted; audit provider quality in Bangla; do not claim the free tier costs zero overall. Pilot B2B sponsorship to subsidize access for low-income women without advertising based on sensitive data.

**45-second pitch:** “Our beachhead is young women managing irregular cycles and hormonal concerns in Bangladesh. We keep tracking, report comprehension and safety free. Plus at a proposed ৳199/month pays for deeper AI analysis, trends and doctor-ready summaries. Local report interpretation and bounded AI usage keep marginal costs lower. We plan a diagnostic-centre pilot and sponsored campus access to reach users affordably. We will validate willingness to pay, retention, clinical safety and cost per active user before scaling. Today's checkout is a simulation, not revenue.”
