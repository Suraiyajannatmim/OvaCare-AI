# OvaCare AI — Aethermind 2026 final-round runbook

**Team PandaBloom | 21 December 2026 | Medical and Healthcare | SDG 3.7**

This is a competition presentation plan, not a clinical-use protocol. Keep the working product unchanged unless an essential release-blocking issue is found.

## 1. Quick links

- [Public guest demo](https://ovacare-ai-bd.vercel.app/live.html?demo=1) — fictional data, no account.
- [AI Guide](https://ovacare-ai-bd.vercel.app/live.html?demo=1#guide) — local knowledge retrieval in guest mode, not live AI.
- [Help Center](https://ovacare-ai-bd.vercel.app/live.html?demo=1#help), [captioned 1080p walkthrough](https://ovacare-ai-bd.vercel.app/help/ovacare-walkthrough.mp4), [English manual](https://ovacare-ai-bd.vercel.app/help/OvaCare-User-Manual-EN.pdf), [Bangla manual](https://ovacare-ai-bd.vercel.app/help/OvaCare-User-Manual-BN.pdf).
- [Business model](BUSINESS_MODEL.md), [AI architecture](AI_ARCHITECTURE.md), [live backend evidence](LIVE_TEST_REPORT.md), [safety evaluation](SAFETY_EVALUATION.md), [audit limitations](AUDIT_FIXES_2026-12-19.md).
- [Official competition rulebook](https://media.aethermind.bracucc.org/Aethermind%202026%20Official%20Rulebook.pdf) (sections 1.3 and 6.1–6.3, pages 3 and 14–16). Check the organizers’ Discord for changes to scheduling or requirements.

## 2. Full panel slot

| Segment | Time | Main focus |
|---|---:|---|
| Live demonstration | 8 min | A coherent fictional patient journey, not a feature inventory |
| Business and market pitch | 5 min | Customer, differentiation, pricing, economics, distribution, impact |
| Judge questions | 5 min | Concise answers backed by evidence and clear limitations |
| Panel transition | 2 min | Setup and changeover; not extra speaking time |

The published judging rubric weights working product 35%, business/scalability/practicality 30%, AI innovation 15%, problem and SDG alignment 10%, and presentation/clarity 10%. Both presenters should be able to explain the full system. A suggested division is presenter A on product and AI, presenter B on business and impact.

## 3. Timed live demo (7:30 + 0:30 buffer)

| Time | Screen and action | Explain |
|---|---|---|
| 0:00–0:35 | Home, fictional guest dashboard | One patient needs an organized history before the next clinical visit. |
| 0:35–1:25 | Daily check-in and cycle | Show tracked symptoms and weekly information; insufficient history is not treated as a reliable prediction. |
| 1:25–2:20 | Evidence Profile | Explain one cycle observation, its reason and a question for a clinician. This is not a diagnosis or risk score. |
| 2:20–3:30 | Reports, sample verification | Compare candidate test name, value, unit and range with the original; confirm only matching readings. Show the resulting verified evidence. |
| 3:30–3:45 | Handoff | A trusted record is the starting point for guidance and clinician preparation. |
| 3:45–4:55 | AI Guide | Prepared synthetic signed-in session: ask an English or Bangla question and show citations and sharing choices. If only guest mode is shown, say it uses local retrieval, not a live model. |
| 4:55–5:30 | Safety | Use a fictional, previously-tested urgent message (“I am bleeding heavily”). Show the alert, then close it. Do not call the emergency number. Rule-based checks run first; signed-in mode adds AI triage. Detection is imperfect. |
| 5:30–6:40 | Doctor Visit Summary | Use the prepared guest session with simulated Plus enabled. Select desired sections, consent, generate and preview the PDF. Real share links require signed-in access. |
| 6:40–7:15 | Care plan or doctor finder, then Help | The tour, searchable guide, bilingual manuals and video address first-time-user complexity. |
| 7:15–7:30 | Closing | Daily tracking → verified evidence → informed next steps → clinician visit preparation. |
| 7:30–8:00 | Buffer | Skip nonessential clicks if a step is slow. |

## 4. Five-minute business pitch

| Time | Topic | Key points |
|---|---|---|
| 0:00–0:20 | Introduction | OvaCare is a multilingual women's health companion for the time between clinician visits. |
| 0:20–0:55 | Problem | WHO estimates PCOS affects 10–13% of reproductive-age women globally, with up to 70% undiagnosed. This is global context, not a Bangladesh-specific prevalence or product market estimate. |
| 0:55–1:30 | Differentiation | Patient-confirmed lab data, transparent cycle evidence and a clinician-ready summary connect everyday tracking with care preparation. |
| 1:30–2:10 | AI | Signed-in Groq/Gemini guide and structured extraction; rules, citations, patient verification and consent constrain the workflow. Guest retrieval is not live AI. |
| 2:10–2:45 | Pricing | Free essentials; proposed Plus BDT 199/month or BDT 1,999/year. Simulated checkout, not a real payment gateway. |
| 2:45–3:30 | Unit economics | Present the illustrative scenario below, including costs and sensitivity. Do not call the remaining amount net profit. |
| 3:30–4:10 | Go-to-market and impact | Planned campus-first pilot, clinician feedback, diagnostic-centre partnerships and sponsored seats. SDG 3.7 alignment; no active partners or proven health outcomes claimed. |
| 4:10–5:00 | Proof and next steps | Audited build QA, previous synthetic live checks, then independent clinical/safety/security review and a focused pilot. |

### Illustrative monthly economics (not actual customers or revenue)

| Assumption / calculation | BDT |
|---|---:|
| 1,000 monthly active users; 5% paid (50 × 199) | 9,950 |
| Payment fees (2%, assumed) | −199 |
| Plus AI modelled heavy usage (50 × 45) | −2,250 |
| Free AI usage (950 × 5, assumed lower usage) | −4,750 |
| Remaining before hosting, support, marketing, clinical review and other costs | 2,751 |

At BDT 15 average Free AI cost instead of BDT 5, the remaining amount becomes −6,749 before other costs. At 10% conversion with BDT 5 Free AI cost, it becomes +10,502. The 20 December report update adds useful local explanations and next steps before optional quota-limited AI, reducing dependence on paid inference without an invented cost-saving percentage. [90-day validation and break-even plan](BUSINESS_MODEL.md#9-final-round-viability-and-sustainability-update-20-december-2026). The model is sensitive to usage and conversion; the team has not validated willingness to pay. See the [full business model](BUSINESS_MODEL.md) for estimates, fair-use constraints and proposed institutional channels.

Sources: [WHO PCOS fact sheet](https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome) and [UN SDG 3](https://sdgs.un.org/goals/goal3).

## 5. What we can substantiate

- The public production baseline on 19 December was `43b758a`, Vercel READY when checked on 20 December.
- [Frontend QA](https://github.com/Suraiyajannatmim/OvaCare-AI/actions/runs/50503541736) and [Android build QA](https://github.com/Suraiyajannatmim/OvaCare-AI/actions/runs/50503541820) succeeded for that audited baseline. Earlier release checks included 120 navigation checks across desktop/mobile and English/Bangla; 11 public HTTP checks passed.
- API v16 live synthetic English and Bangla replies and selected urgent probes passed on 16 December. The tests do not show comprehensive clinical safety. An earlier single synthetic report extracted 8/8 values; that is not population-level OCR accuracy.
- The earlier independent *synthetic rule-only* safety evaluation initially measured 70.5% recall, 92.5% precision and 93.1% specificity. Tuned regression results are not independent. Neither the rules nor the combined model system is clinically validated.
- The guest Guide retrieves English summaries with localized framing, or declines unsupported topics. The knowledge base still awaits clinician review. Some safety gaps, some untranslated text and physical-device testing remain; see [audit limitations](AUDIT_FIXES_2026-12-19.md).
- The 3:33 walkthrough and both manuals work as offline backups. They show the earlier canned guest answer in one scene; current guest responses are retrieved and remain clearly labelled as not live AI.

## 6. Judge Q&A — concise answers

| Likely question | Defensible answer |
|---|---|
| More than a period tracker or AI wrapper? | Deterministic evidence, patient verification, privacy controls and clinician preparation are connected workflows; AI is only one component. |
| Can it diagnose PCOS or recommend treatment changes? | No. Screening and explanations organize observations for clinician discussion, not diagnosis or prescribing. |
| What if AI is wrong or misses an emergency? | The model is constrained by rules, citations, verification and output checks. Remaining misses and independent validation must be addressed before clinical use. |
| Does the guest demo really call AI? | No. It is local retrieval from team-written summaries. Real provider-backed AI is available through the signed-in path. |
| Can the team prove data protection? | Earlier synthetic isolation tests passed (16/16). The model uses only consented context categories; independent security review is pending. |
| Why BDT 199? | Proposed price for deeper analysis and convenience while essentials stay free; real willingness to pay has not been validated. |
| Will it scale? | The scenario shows sensitivity to usage, conversion and fees. Deterministic features and fair-use limits help; measure actual cost before scaling. |
| Competitors and market? | Initial segment is university students and young adults in Dhaka; the value proposition is a verified-evidence care loop rather than merely calendar tracking. No validated market size or superiority claim. |
| Social impact? | SDG 3.7 alignment via reproductive-health information and care navigation. Pilot measures: verification rate, retention, follow-up completion and clinician feedback. |
| What is the next milestone? | Clinician review, independent broader safety and security validation, physical-device tests, then a consenting pilot. |

## 7. Preflight and fallback

- [ ] Rehearse two timed 20-minute slots, including questions and transitions.
- [ ] Open the explicit guest URL, complete or skip the tour, prepare fictional report and simulated Plus. Do not reload the prepared guest session.
- [ ] Recheck an existing synthetic signed-in account in English and Bangla; keep private credentials and real health data off-screen.
- [ ] Generate a sample Visit Summary PDF in advance; download the deck, walkthrough and manuals to both laptops. Listen to the synthetic narration once.
- [ ] Check presentation display, charger, HDMI/USB-C adapter and backup hotspot. Review organizers’ final panel instructions.
- [ ] Avoid unnecessary product changes, credential changes or backend deployment. Observe the official code freeze.

Fallback: use local-retrieval guest guidance if live AI is slow (say that it is not live AI). If network fails, use a previously cached guest shell where available or offline media. If projector fails, show the local deck and PDF on the backup laptop. Do not use real medical records.

All figures above are sourced global context, documented engineering tests, or explicitly labelled assumptions. No commercial traction, medical certification, clinical outcomes or comprehensive safety claim is made.
