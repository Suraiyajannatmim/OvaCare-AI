# OvaCare AI

**A multilingual women's health companion for Bangladesh.** Understand menstrual and hormonal health, verify medical reports, track progress and prepare for conversations with clinicians — in English, বাংলা and Banglish.

| | |
|---|---|
| Team | PandaBloom |
| Competition | Aethermind 2026 National Innovation Challenge (BRAC University Computer Club) |
| Track | Medical and Healthcare |
| SDG | SDG 3 — Good Health and Well-being, target 3.7 |
| Business model | Proposed freemium with future institutional partnerships |
| Competition demo | [Open OvaCare AI](https://ovacare-ai-bd.vercel.app/live.html?demo=1) |
| Integrated source | [live-integration](https://github.com/Suraiyajannatmim/OvaCare-AI/tree/live-integration) |
| Public website | [OvaCare AI](https://ovacare-ai-bd.vercel.app/) |
| User guide | [Help Center](https://ovacare-ai-bd.vercel.app/live.html?demo=1#help) |
| Walkthrough | [Watch the 1080p guide](https://ovacare-ai-bd.vercel.app/help/ovacare-walkthrough.mp4) |
| User manuals | [English](https://ovacare-ai-bd.vercel.app/help/OvaCare-User-Manual-EN.pdf) · [বাংলা](https://ovacare-ai-bd.vercel.app/help/OvaCare-User-Manual-BN.pdf) |
| License | MIT |

> Research and competition MVP. OvaCare supports health education and care navigation; it does not diagnose, prescribe or replace a clinician. Use fictional records in demonstrations. The public competition demo requires no account; development previews may require Vercel authorization.

## Problem and solution

Women in Bangladesh often face fragmented reproductive-health information, difficult medical terminology and limited access to specialist care. OvaCare brings report understanding, cycle tracking, multilingual guidance and appointment preparation into one connected experience. The intended audience includes women aged 18–35, especially users who prefer Bangla or Banglish and those outside major cities.

## What makes OvaCare different

- **Verify-first report intelligence:** AI extracts values; the patient checks them against the original report. Only confirmed values can enter clinical explanations and longitudinal charts. Deterministic code calculates the status against the printed reference range.
- **PCOS / PMOS Evidence Profile:** deterministic cycle statistics, symptoms and verified lab trends, cited guideline observations, missing information and questions to discuss with a clinician. No diagnostic score or automated diagnosis.
- **Grounded AI Guide:** retrieval from a small, team-written knowledge base, linked references, consent-scoped context and Groq-to-Gemini provider failover.
- **Two-layer safety screening:** shared English, Bangla and Banglish rules plus a model-based check for signed-in requests. Emergency and crisis support is not a substitute for professional triage; detection can miss emergencies.
- **Doctor Visit Summary:** patient-selected information, lab trends and evidence observations in bilingual PDF exports, with optional expiring, revocable sharing links.

## Integrated application

| Area | Implementation |
|---|---|
| Home and health analytics | Cycle overview, evidence profile, symptoms and care preparation |
| Accounts and privacy | Supabase Auth, owner-scoped database access, consent controls |
| Medical reports | Private uploads, AI extraction, human verification, explanation and history |
| AI Guide | Live provider-backed answers for signed-in users, citation links, safety filtering |
| Tracking | Cycle records, wellness logs, medication and follow-up schedules |
| Doctor preparation | Directory, educational guidance, consented summary and sharing |
| Mobile | Installable web app and Capacitor Android project; native reminders and PDF sharing implemented, device checks pending |
| Subscription | Interactive demo checkout and simulated Plus access; no real payments |
| Guest mode | Synthetic records for demonstrations; not equivalent to live authenticated AI |
| Help and onboarding | Searchable Help & user guide, 1-minute guided tour (English/Bangla, desktop/mobile), 3½-minute walkthrough video with captions, English and Bangla PDF manuals |

The original static HTML pages remain as design prototypes. The integrated application is served through `live.html` with `live.js` and `live.css`. The two experiences are not identical; the competition link above opens the integrated demo.

### Prototype design references

The following screenshots illustrate the original design direction, not necessarily the latest integrated build.

| Dashboard | Cycle tracker |
|---|---|
| ![Original dashboard](docs/screenshots/home-desktop.png) | ![Original cycle tracker](docs/screenshots/cycle-desktop.png) |

| Report review | AI Guide |
|---|---|
| ![Original report review](docs/screenshots/report-verify-desktop.png) | ![Original AI Guide](docs/screenshots/ai-guide-desktop.png) |

## Architecture

```mermaid
flowchart TD
  U[Web / PWA / Android] --> A[Supabase Auth]
  U --> C[Shared deterministic core]
  A --> E[Supabase Edge Function]
  E --> D[(Postgres with RLS)]
  E --> S[Private report storage]
  E --> G[Groq and Gemini]
  C --> P[Evidence profile and safety rules]
  G --> V[Human verification and output filters]
  V --> R[Verified observations and explanations]
  R --> P
  P --> H[Doctor Visit Summary]
```

- **Frontend:** HTML, CSS, JavaScript, shared ES modules, service worker.
- **Backend:** Supabase Auth, PostgreSQL, private storage and Deno Edge Functions.
- **AI:** Groq, Gemini, structured extraction, grounded retrieval and safety filters.
- **Mobile:** Capacitor with native integrations.
- **Deployment and QA:** GitHub Actions, Vercel preview, browser and unit tests.

See [AI architecture](docs/AI_ARCHITECTURE.md) for the detailed design.

## Verification and deployment

**19 December Help release:** see the [release overview](docs/HELP_RELEASE.md), [local verification report](docs/TESTING_REPORT_2026-12-19.md), and [release-candidate browser QA](https://github.com/Suraiyajannatmim/OvaCare-AI/actions/runs/50492953204). The previous v16 live backend verification is in [the live test report](docs/LIVE_TEST_REPORT.md); this release does not change the backend.

Historical status as checked on 15 December 2026 (Bangladesh time), for application commit `eb9bb01`:

| Check | Result |
|---|---|
| Vercel integrated preview | READY |
| Supabase Edge Function | API v15, ACTIVE; all eight changed backend files matched the application commit |
| GitHub Actions frontend QA | Success |
| GitHub Actions live QA Android | Success |
| Historical live v14 report test | 8/8 values correct on one synthetic text report |
| Historical live v14 account isolation | 16/16 checks passed |
| Medication filter | 17/17 synthetic cases |
| Second blind rules evaluation, first run | 70.5% recall; 92.5% precision; 93.1% specificity |
| Provider outage testing | Mocked outages tested; live forced outage pending |
| Physical Android testing | Pending |

The two blind datasets used different cases; their first-run scores are not a controlled before-and-after comparison. Later perfect scores followed tuning on those datasets and are regression results, not independent estimates. Combined rules-plus-AI screening has not been independently measured on live unseen cases. None of these tests establish clinical validation. The live v14 results do not by themselves verify v15 end to end.

## Business model and impact

Proposed free access to core education, tracking, safety guidance and the evidence profile; proposed Plus at BDT 199/month or BDT 1,999/year for additional analysis and convenience. Checkout is demonstration-only and collects no real payment credentials. Clinic, diagnostic-centre and institutional partnerships are proposed, not active. See the [business model and unit economics](docs/BUSINESS_MODEL.md) for assumptions, costs and sustainability analysis.

OvaCare aligns with SDG 3.7 by improving access to reproductive-health information and care navigation in a familiar language. Social impact and willingness to pay remain to be validated with real users.

## Run locally

From the repository root on `live-integration`:

```bash
node scripts/materialize-help-video.mjs
python -m http.server 8000
```

Open `http://localhost:8000/live.html?demo=1` for the synthetic guest experience. Live account features depend on the configured backend. Never commit API secrets, private health data or test credentials. Backend deployment requires authorized Supabase access.

## Project structure

```text
live.html / live.js / live.css   Integrated web application
live-help.js                    Help Center and guided tour
help/                           Walkthrough video, captions and PDF manuals
live-sw.js / live.webmanifest   Installable web shell
core/                           Shared safety, evidence and retrieval logic
supabase/functions/api/         Edge Function and API routes
supabase/migrations/            Database schema and policies
mobile/                         Capacitor application and web bundler
tests/                          Browser, unit, safety and database tests
scripts/                        Core synchronization and cost modelling
docs/                           Architecture, evaluation and business model
.github/workflows/              Automated QA
```

## Safety, privacy and release gates

The system is educational and non-diagnostic. Medical report values must be confirmed by the patient. The AI is instructed and filtered to avoid treatment changes and medication instructions; these controls are imperfect. The signed-in application processes sensitive information under consent and access-control rules, unlike the original static prototype. Clinical content review, live v15 regression tests, wider unseen safety evaluation, security follow-up, and physical Android camera, notifications and sharing checks remain release gates. Use synthetic data for judging.

## Documentation

- [Development progress](PROGRESS.md)
- [Earlier release status](PROJECT_STATUS.md)
- [AI and safety architecture](docs/AI_ARCHITECTURE.md)
- [Safety evaluation and limitations](docs/SAFETY_EVALUATION.md)
- [Live backend test report (v14)](docs/LIVE_TEST_REPORT.md)
- [Business model](docs/BUSINESS_MODEL.md)
- [User manual — English (PDF)](help/OvaCare-User-Manual-EN.pdf) · [বাংলা (PDF)](help/OvaCare-User-Manual-BN.pdf)
- [Walkthrough video](help/ovacare-walkthrough.mp4) and its [reproducible pipeline](docs/video/README.md)
- [Help Center, tour and manuals release (19 Dec 2026)](docs/HELP_RELEASE.md)

## Development history and AI usage disclosure

Team PandaBloom directed the concept, requirements, product decisions and review. ChatGPT (OpenAI) and Claude (Anthropic) assisted with design, coding, testing, documentation and pitch preparation.

The repository was created on 24 November 2026. Earlier experiments included Groq, Gemini, OCR and Supabase before the official build period. The source tree at commit `34201d1` (30 November 2026) was frontend-only; subsequent integrated work is tracked separately on `live-integration`. The team has reported discussing repository eligibility with an organizer. Original commits are preserved in the [history archive](https://github.com/Suraiyajannatmim/OvaCare-AI/tree/history-original-imports-2026-12-04), retained during the 4 December commit-title cleanup. The organizer determines eligibility; this README does not assert approval.

## License

[MIT](LICENSE).

### Walkthrough media

The original 1080p MP4 is stored in five binary parts under `help-source/walkthrough/` because the remote import transport limits individual uploads. Run `node scripts/materialize-help-video.mjs` to assemble and checksum-verify the identical video. CI and Vercel do this automatically. The PDF manuals and subtitles are tracked directly. No video quality was reduced.
