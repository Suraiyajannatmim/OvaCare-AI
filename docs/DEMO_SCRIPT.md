# OvaCare AI — final-round judge demo

**Team PandaBloom · Aethermind 2026 · 21 December · 3-minute backup rehearsal**

The official final slot is longer: use the [full 20-minute runbook](FINAL_ROUND.md) for the 8-minute live demo, 5-minute business pitch, 5-minute Q&A and 2-minute transition. This condensed sequence is only for quick practice or a shortened demo requested by the panel.

Tell a single story: a fictional patient tracks symptoms, understands verified evidence, gets guidance, and prepares for a clinician visit. Avoid opening all 12 features one by one.

## Rehearse before going on stage

- Open the [public judge demo](https://ovacare-ai-bd.vercel.app/live.html?demo=1) in a fresh tab. No account is needed. Complete or skip the optional first-run tour so the dashboard is ready.
- For the premium PDF demonstration, enable Plus using the explicitly **simulated** checkout in that demo session. Do not reload afterward (guest Plus may reset). Preselect the desired report-summary sections and rehearse the consent and Generate steps. Guest mode does not create real share links.
- Keep the public [Help Center](https://ovacare-ai-bd.vercel.app/live.html?demo=1#help), [walkthrough MP4](https://ovacare-ai-bd.vercel.app/help/ovacare-walkthrough.mp4), [English PDF](https://ovacare-ai-bd.vercel.app/help/OvaCare-User-Manual-EN.pdf) and [Bangla PDF](https://ovacare-ai-bd.vercel.app/help/OvaCare-User-Manual-BN.pdf) available. Download the video and PDFs in advance for a connection-independent backup.
- Check the laptop projector, text size, internet and backup hotspot. If demonstrating actual provider-backed AI separately, use a prepared synthetic signed-in account and do not display its password or any private records.
- Do not click the emergency call link during a demonstration. Show the alert and close it.
- Listen to the walkthrough narration throughout once; it is synthetic. Confirm it is suitable before playing it for judges.

## Three-minute sequence

| Time | Show | Say | Judging criterion |
|---|---|---|---|
| 0:00–0:20 | Home | “OvaCare connects menstrual and hormonal health tracking, understandable evidence and clinician-visit preparation in one bilingual experience.” | Problem, SDG 3.7 |
| 0:20–0:40 | Daily check-in → weekly overview | “A short check-in captures symptoms, mood, sleep and other daily signals. The weekly care loop uses these records to adjust suggested tasks with a stated reason.” | Retention, usefulness |
| 0:40–1:05 | Evidence profile → one observation and next steps | “The profile uses transparent, cited rules to organize cycle patterns, symptoms and confirmed reports. It suggests questions for a clinician, not a diagnosis.” | Explainability, AI innovation |
| 1:05–1:30 | Reports → sample report → review or verified range bar | “AI can extract information, but values do not enter the verified evidence until the patient confirms them. The range bar uses the reference range printed on that report.” | Trust, report intelligence |
| 1:30–1:55 | AI Guide → normal question and sources; then a tested Bangla red-flag example | “In the guest demo, the answer is the closest matching summary from our curated knowledge base, with its source, and it is labelled as not live AI; unrelated questions are declined. Signed-in mode uses live providers. Both modes have rule-based safety screening; signed-in mode adds AI triage. The emergency screen demonstrates escalation, not guaranteed detection.” | Multilingual, safeguards |
| 1:55–2:25 | Visit Summary → select information, consent, generate | “A doctor-ready PDF brings selected cycle records, verified labs, trends and personal questions together. Real signed-in summaries can also be shared through an expiring, revocable link.” | Care continuity, privacy |
| 2:25–2:45 | Help → optional guided tour, bilingual manuals, walkthrough | “We acted on usability feedback: the tour and searchable bilingual help let first-time users learn the features at their own pace.” | User experience, iteration |
| 2:45–3:00 | Home or Subscription; switch language if time permits | “Essential tracking and safety stay free. Plus is proposed at ৳199/month; checkout is simulated, and institutional partnerships are planned, not active.” | Business model, accessibility |

If the timer is tight, skip opening Subscription and state the pricing while leaving the Help page visible. Reserve the full 3:33 walkthrough as a backup or a separate requested video, not part of the three-minute live pitch.

## Backup answers — be precise about what has been verified

- **Does it diagnose or prescribe?** No. It is designed for education, records and care navigation; clinical decisions remain with qualified professionals. Guardrails are imperfect and clinical review remains pending.
- **Live AI or hard-coded?** The public guest session intentionally uses fictional records and no AI provider: AI Guide answers are team-written knowledge-base summaries chosen by local retrieval, shown with their sources and labelled “Guest demo · not live AI”; questions the knowledge base does not cover are declined. The signed-in API uses Groq and Gemini, with linked sources, consent-scoped context, and provider failover logic. Live synthetic English and Bangla responses and safety probes passed on v16 on 16 December.
- **How accurate is it?** The second blind synthetic rules set initially measured 70.5% recall, 92.5% precision and 93.1% specificity. Later tuning on stored sets is regression testing, not independent clinical accuracy. An additional AI safety layer caught an indirect Banglish example missed by the rules in a live synthetic v16 smoke test. No combined-layer clinical sensitivity or guarantee is established.
- **Report accuracy?** 8/8 values were correctly extracted from one synthetic text report in the earlier live v14 test, with verification enforced. That is not an estimate of population-level OCR accuracy.
- **Privacy?** In earlier live synthetic tests, all 16 tested cross-account and anonymous isolation checks passed. The signed-in app uses scoped data access, consent, and expiring revocable sharing. A broader independent security review, including Auth hardening and retirement of the QA harness, remains pending.
- **Business model?** Free includes essentials; Plus is proposed at ৳199/month or ৳1,999/year. The cost model estimated about ৳0.19–0.24 per AI Guide message, and roughly ৳45/month for an assumed heavy Plus user. At the maximum fair-use cap, estimated AI cost alone can exceed the monthly price, so cost management and actual usage validation matter. No real payments or signed partnerships are claimed.
- **Mobile/offline?** Web/PWA and Capacitor Android builds exist. The guest demo and local rule-based safeguards can work from a previously cached shell. Live AI and synced records require connectivity. Android CI passed; physical-device verification is still pending.
- **Evidence of readiness?** The 19 December frontend CI includes 120 navigation checks spanning both languages and desktop/mobile viewports. Public HTTP checks passed 11/11; live video and both manuals were verified. Engineering tests are not clinical efficacy or actual user-impact metrics.

## Fallback order

1. Use the public guest demo if the signed-in AI provider is slow.
2. If internet is unavailable, use the previously loaded guest demo if available.
3. If the site or projector fails, use the downloaded walkthrough and manual. Explain honestly which interactions are a recorded demo.
4. For technical evidence, open [AI architecture](AI_ARCHITECTURE.md), [safety evaluation](SAFETY_EVALUATION.md), [live backend results](LIVE_TEST_REPORT.md) and [release QA](TESTING_REPORT_2026-12-19.md). Do not improvise claims of clinical validation, real payment processing or active partners.
