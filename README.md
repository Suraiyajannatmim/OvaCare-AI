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
| Guest mode | Synthetic records and locally retrieved knowledge-base summaries with linked sources; not live AI |
| Help and onboarding | Searchable Help & user guide, 1-minute guided tour (English/Bangla, desktop/mobile), 3½-minute walkthrough video with captions, English and Bangla PDF manuals |

The original static HTML pages remain as design prototypes. The integrated application is served through `live.html` with `live.js` and `live.css`. The production root and `/index.html` are configured to temporarily redirect to the integrated app. The legacy prototype pages remain for design reference. Use the explicit competition demo link above for direct guest access.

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

**Current competition release — 19 December 2026 (Bangladesh time):** the Help and onboarding release is deployed to the public production site on top of API v16. Both `main` and `live-integration` contain the imported Help release. The public demo requires no login.

| Check | Result |
|---|---|
| Public Vercel production | Ready; 11/11 unauthenticated HTTP checks passed |
| Help and media | Live Help and first-run tour checked in browser; both PDFs, captions and original MP4 byte-identical to release assets; 1080p video playback and byte-range seeking verified |
| Frontend QA | Passed, including 120 navigation checks across desktop/mobile and English/Bangla ([run](https://github.com/Suraiyajannatmim/OvaCare-AI/actions/runs/50492953204)) |
| Android CI build | Passed ([run](https://github.com/Suraiyajannatmim/OvaCare-AI/actions/runs/50492953258)); physical-device testing pending |
| Supabase API v16 (16 Dec) | 19/19 deployed runtime files match the Stage 3 release; live synthetic EN/BN citations and urgent screening probes passed |
| Historical v14 report test | 8/8 values correct on one synthetic text report |
| Historical v14 account isolation | 16/16 checks passed |
| Medication filter | 17/17 synthetic cases |
| Second blind rules evaluation, first run | 70.5% recall; 92.5% precision; 93.1% specificity; later tuned regression results are not independent |
| Provider failover | Mocked outages tested; forced live outage pending |

See the [Help release](docs/HELP_RELEASE.md), [19 December testing report](docs/TESTING_REPORT_2026-12-19.md) and [v16 live backend report](docs/LIVE_TEST_REPORT.md). The Help release did not change the backend. These are engineering checks on synthetic examples and fixtures, not clinical validation, a guarantee of safety or a representative estimate of clinical performance. Independent evaluation of the combined safety layers remains pending.

**Final audit fixes:** see [audit fixes and remaining limitations](docs/AUDIT_FIXES_2026-12-19.md). Guest Guide responses now retrieve topic-specific educational summaries or decline unsupported questions, with no live provider call. The earlier video and manuals depict the previous canned answer in one scene; the Help Center marks this difference. The backend and safety core are unchanged.

**Presenting on 21 December?** Use the [three-minute judge demo and rehearsal checklist](docs/DEMO_SCRIPT.md) and keep the downloaded walkthrough and manuals as backups.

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

The system is educational and non-diagnostic. Medical report values must be confirmed by the patient. The AI is instructed and filtered to avoid treatment changes and medication instructions; these controls are imperfect. The signed-in application processes sensitive information under consent and access-control rules, unlike the original static prototype. Clinical content review, wider unseen safety evaluation of the combined layers, security follow-up, and physical Android camera, notifications and sharing checks remain release gates. Use synthetic data for judging.

## Documentation

- [Development progress](PROGRESS.md)
- [Earlier release status](PROJECT_STATUS.md)
- [AI and safety architecture](docs/AI_ARCHITECTURE.md)
- [Safety evaluation and limitations](docs/SAFETY_EVALUATION.md)
- [Live backend test report (v16, with historical v14–15 results)](docs/LIVE_TEST_REPORT.md)
- [Business model](docs/BUSINESS_MODEL.md)
- [User manual — English (PDF)](help/OvaCare-User-Manual-EN.pdf) · [বাংলা (PDF)](help/OvaCare-User-Manual-BN.pdf)
- [Walkthrough video](https://ovacare-ai-bd.vercel.app/help/ovacare-walkthrough.mp4) and its [reproducible pipeline](docs/video/README.md)
- [Help Center, tour and manuals release (19 Dec 2026)](docs/HELP_RELEASE.md)

## Development history and AI usage disclosure

Team PandaBloom directed the concept, requirements, product decisions and review. ChatGPT (OpenAI) and Claude (Anthropic) assisted with design, coding, testing, documentation and pitch preparation.

The repository was created on 24 November 2026. Earlier experiments included Groq, Gemini, OCR and Supabase before the official build period. The source tree at commit `34201d1` (30 November 2026) was frontend-only; subsequent integrated work is tracked separately on `live-integration`. The team has reported discussing repository eligibility with an organizer. Original commits are preserved in the [history archive](https://github.com/Suraiyajannatmim/OvaCare-AI/tree/history-original-imports-2026-12-04), retained during the 4 December commit-title cleanup. The organizer determines eligibility; this README does not assert approval.

## License

[MIT](LICENSE).

### Walkthrough media

The original 1080p MP4 is stored in five binary parts under `help-source/walkthrough/` because the remote import transport limits individual uploads. Run `node scripts/materialize-help-video.mjs` to assemble and checksum-verify the identical video. CI and Vercel do this automatically. The PDF manuals and subtitles are tracked directly. No video quality was reduced.
