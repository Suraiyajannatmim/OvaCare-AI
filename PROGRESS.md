# OvaCare AI — development progress

Competition: Aethermind 2026, 21 December 2026. Branches: `main` (public production) and `live-integration` (integration). This file is updated after each stage. The earlier release notes are kept in `PROJECT_STATUS.md`.

## Evidence reliability upgrade — 20 December 2026 (Bangladesh time)

- Reusable estimate rule, chronological self-backtest, matched baseline comparisons, explicit abstention and current-verification cross-checks in Home, analytics and weekly care. New bilingual reliability panel and offline shell update.
- Ten synthetic sequences: 49 opportunities, 35 issued, 14 withheld; mean absolute errors 2.97 / 3.31 / 2.97 days (rolling average / 28-day / last interval) on matched cases. No clinical claims. Seven stale/unverified sentinels excluded.
- Node tests and [GitHub browser CI](https://github.com/Suraiyajannatmim/OvaCare-AI/actions/runs/50542153367) passed at `045ebcc` (including 120 section/navigation checks); no Supabase changes. See [reliability evaluation](docs/EVIDENCE_RELIABILITY.md).

## Final-round documentation and readiness — 20 December 2026 (Bangladesh time)

- Organized the public README around the competition entry link, current product walkthrough, connected care workflow, verified engineering evidence and clearly identified remaining limitations.
- Added [the final-round runbook](docs/FINAL_ROUND.md): full 20-minute slot, timed live demo, business pitch, defensible cost scenario, Q&A, preflight checklist and offline fallback. Retained the three-minute script as a shortened practice option.
- Read-only baseline check: both GitHub branch heads pointed to `43b758a`; Vercel production was READY for that same audited application commit. [Frontend QA](https://github.com/Suraiyajannatmim/OvaCare-AI/actions/runs/50503541736) and [Android QA](https://github.com/Suraiyajannatmim/OvaCare-AI/actions/runs/50503541820) completed successfully for that baseline.
- Documentation-only update. No code, database schema, secrets, safety rules, backend deployment, subscription logic or media changes; no new clinical validation. The existing backend remains API v16 as recorded in the live test report. Recheck signed-in English and Bangla answers on a synthetic account before the panel.
- Product freeze is recommended before the final; preserve the public demo, video and existing manuals. No original commits were rewritten.

## Final audit fixes — 19 December 2026 (Bangladesh time)

- Imported the independently reviewed patch based on `f89377a`: production root redirect, question-specific guest Guide summaries and citations (no live AI), Bangla subscription feature labels, small accessibility fixes, and offline shell v9.
- Added 46 fixed-question retrieval evaluation cases and desktop/mobile Guide browser regression tests. The guest Guide declines unsupported questions; retrieved summaries are English with localized framing and await clinician review.
- No changes to `core/`, `supabase/` or backend API v16. Existing safety limitations remain; see [audit fixes and limitations](docs/AUDIT_FIXES_2026-12-19.md).
- Help now explicitly notes that the existing video and manual AI Guide screenshots depict the earlier guest demo.

## Help and onboarding public release — 19 December 2026 (Bangladesh time)

- Imported all six Help and onboarding source commits plus an integration fix, preserving the existing branch history. The full-quality 1080p walkthrough is reconstructed from five Git-tracked parts and verified against the original SHA-256; no video bytes were changed.
- Added guided first-run onboarding, bilingual searchable Help, English and Bangla illustrated manuals, a captioned walkthrough, grouped dashboard tools, verified-report range bars and clearer next steps.
- Vercel production was successfully deployed from `main`. Frontend browser QA passed, including the Help/tour suite and 120 desktop/mobile English/Bangla checks; Android CI build passed. All 11 public HTTP checks passed. Both public manuals, the captions and the full-quality 1080p video matched the release assets byte-for-byte. Live browser playback and HTTP byte-range support were confirmed.
- No database migrations, secret changes, subscription changes or Edge Function deployments were needed. The existing API v16 remains the backend.
- See [Help release](docs/HELP_RELEASE.md), [testing report](docs/TESTING_REPORT_2026-12-19.md), and [GitHub browser QA](https://github.com/Suraiyajannatmim/OvaCare-AI/actions/runs/50492953204). The public deployment is [the judge demo](https://ovacare-ai-bd.vercel.app/live.html?demo=1).
- Remaining limitations: synthetic narration (listen through once before judging), native-speaker review of localized text, independent clinical review, and testing on a physical Android device.

## Stage 3 public release — 16 December 2026 (Bangladesh time)

- **GitHub:** nine bundle commits replayed with their original file-tree hashes and source commit IDs recorded in the new commit messages. Merge commit `1d8c24b` preserves all prior remote commits, the existing README and the public release smoke checks. Both `live-integration` and `main` were advanced without force-pushing.
- **Supabase:** Edge Function `api` v16 ACTIVE. All 19 deployed runtime source files are identical to the merged source; the unreferenced backend copy of the care-loop module is omitted by bundling. No database schema or secret changes were made.
- **Verification:** GitHub frontend QA and Android QA passed. Local core sync, 474 synthetic emergency/non-emergency classifications, 17 medication-filter cases, care-loop, evidence, citation and reminder tests passed (one advisory classification differs in the holdout set). Live synthetic English and Bangla Guide responses returned linked citations, rule-based emergencies were caught, and Gemini AI triage caught an indirect Banglish emergency missed by the rules. Unauthenticated Guide requests returned HTTP 401.
- **Public release:** Vercel production deployment of `1d8c24b` READY. All 11 unauthenticated HTTP checks passed on `https://ovacare-ai-bd.vercel.app`; the judge demo is accessible at `/live.html?demo=1`. 
- **Remaining:** independent clinical validation, physical-device Android testing, forced provider failover, further security review (including leaked-password protection and retiring the QA harness), and real payment integration remain outside these release checks. Payments are simulated.

## Deployment update — 15 December 2026 (Bangladesh time)

- All 11 original Stage 1–2 commits were imported and pushed without rewriting history. Application commit: `eb9bb01`.
- Supabase was restored to `ACTIVE_HEALTHY`. Edge Function `api` v15 was deployed, and all eight modified backend files were verified against the application commit.
- Vercel preview for `eb9bb01` is READY; frontend QA and live QA Android workflows both report success on GitHub Actions.
- The README now distinguishes the original static prototype from the integrated demo. Earlier stage notes below describe historical checkpoints, not current deployment status.
- At this checkpoint, live v15 verification was still pending; see Stage 3 below for the later results. Independent combined-layer safety evaluation, clinical review, security follow-up, and physical Android testing remain pending. Payments remain simulated.

## Stage 3 — 15 December 2026 (v15 verified live; AI Guide, check-in, robustness)

### Live verification of v15
- **Deployment:** v15 is byte-identical to `eb9bb01`.
- **Safety:** all 4 previously failing safety cases are fixed live. The AI triage layer caught 4 of 4 indirect emergencies the rules miss.
- **Visit summary:** the evidence section works on real verified labs.
- **Problems found and fixed in `f158292`:** full-width citation brackets, provider token budgets, and triage/answer provider separation.
- Details: `docs/LIVE_TEST_REPORT.md`.

### Completed
- **AI Guide redesign:**
  - compact toolbar, tall chat with bubbles, bilingual starter prompts
  - trust chips on each answer (safety-screened, number of sources) and an emergency footnote
  - in the guest demo, real knowledge-base retrieval shows labelled sources
- **30-second daily check-in:**
  - one accessible sheet whose values match the database constraints; prefills when editing
  - check-in bar with streak on Home
  - saving refreshes the weekly loop and safety-screens the note
  - heavy bleeding with dizziness escalates to the emergency dialog
  - new browser test
- The Home mood widget is renamed "Mood support" to avoid two "check-in" cards.

### Pre-release deployment status (superseded by 16 December release above)
- **GitHub:** Stage 3 bundle merged on 16 December, with the release smoke checks and existing README preserved. The nine original Stage 3 commits were imported from bundle head `2841a2d`; the GitHub connector replays their original trees and messages with new commit IDs. The previous remote history is preserved.
- **Edge Function:** v15 (= `eb9bb01`). **The robustness fix `f158292` needs deploying as v16.**
- **Vercel:** the `live-integration` preview is behind Vercel team login. **The public URL `ovacare-ai-bd.vercel.app` serves `main`, which has none of Stages 1–3.** Before the final, merge `live-integration` into `main` (or promote the preview), then verify the public URL in a private window.

## Stage 2b — 15 December 2026 (care loop, doctor view, welcome redesign, Android)

### Completed
- **Weekly care loop** (`core/care-loop.js`, 5 unit scenarios):
  - this week vs last week: check-ins, mood, sleep, activity, symptoms and task completion
  - per-medicine reminder adherence, counting scheduled days only
  - up to 3 prioritised focus items, each with its rule
- **Adaptive daily plan**: lighter plan, rest bias, and sleep, medicine-routine and visit-prep tasks. Every adapted task is labelled "Adapted this week" with the reason. Doses are never changed. A "Your week" card appears on Home and on the Care plan.
- **Doctor-facing**:
  - QR code for the expiring share link (vendored MIT library, works offline and on Android)
  - clinician view with a read-only header, live expiry countdown, how-to-read guidance and print
  - new browser test `tests/live-clinician-view.mjs`
- **Welcome and sign-in redesign**: value proposition with four proof points, a clear button hierarchy and a prominent demo entry. Two panels on desktop, stacked on mobile.
- **Android**:
  - Sunday 19:30 weekly-summary notification with generic lock-screen text
  - the mobile build ships `core/` and `vendor/`
- **Demo script for judges**: `docs/DEMO_SCRIPT.md`.
- **CI** now runs the care-loop, native-reminder and clinician-view tests.

### Historical blocker (resolved by Stage 3)
- The earlier GitHub push and v15 deployment had not yet completed at the Stage 2b checkpoint.

## Stage 2 — 14 December 2026 (live verification, doctor summary, business model)

### Completed
- **Backend restored** (`ACTIVE_HEALTHY`). The deployed Edge Function v14 was confirmed byte-identical to `d1b578b`, and a backup was kept before any change.
- **Live tests on the production backend** (`docs/LIVE_TEST_REPORT.md`), using the team's existing `qa` harness and synthetic accounts only:
  - Real Supabase sign-in works.
  - Unauthenticated calls are rejected.
  - Groq `gpt-oss-120b` and Gemini are configured and answering.
  - Report analysis works end to end: extraction 8/8 correct → verification refused while values pending → patient confirmation → 8 observations with correct range flags → EN and BN explanations with no dosing.
  - 16/16 cross-user and anonymous isolation checks pass.
  - The live v14 safety bugs are confirmed (3 misses, 1 false emergency). The Stage 1 code fixes them, pending deployment.
- **Doctor Visit Summary evidence section**:
  - cited observations, lab trends across the printed range, missing tests and personalised clinician questions
  - computed on the server for share snapshots, and in the browser for the guest demo
  - bilingual PDF fits 2 pages
- **Evidence profile on the home dashboard**: a compact card showing the top observations and the number of questions ready for the doctor.
- **Business model** (`docs/BUSINESS_MODEL.md`):
  - sourced market context and freemium plus proposed B2B2C channels
  - unit economics measured from live reply sizes at December 2026 prices (`scripts/unit-economics.mjs`)
  - break-even, go-to-market, risks and SDG indicators
- **Fair-use AI limits** changed from 10/100 to **8/30** a day (migration applied live). The old Plus cap allowed about ৳717 a month of AI cost per user against a ৳199 price.
- **Subscription page**: the evidence profile is listed as free, and a proposed-partners card is added (clearly marked "not yet active").

### Deployment status (Stage 2)
- Database migration `fair_use_ai_limits`: **applied**.
- Edge Function: **still v14, waiting for the commits to be pushed to GitHub.** This environment has no outbound route Supabase can fetch code from. Once `live-integration` contains these commits, deploy with `supabase functions deploy api`, or ask Claude to deploy it pinned to the pushed commit.
- Frontend (Vercel): deploys automatically after the push.

### Security notes
- **Supabase advisor**: only expected findings remain (service-role-only tables; owner-checked report RPCs). Leaked-password protection is still **off** and needs to be turned on in the dashboard.
- **`qa` schema**: it is not reachable from the API, but it stores a shared test password in function source. **Drop it after the competition.**

## Stage 1 — 14 December 2026 (safety, evidence engine, grounded AI)

### Completed

- **Unified safety engine** (`core/safety-core.js`), shared by:
  - guest mode, signed-in mode and the Android bundle in the browser
  - the Edge Function
- **All 7 previously reported safety failures fixed.** The medication filter now removes "500 milligrams" and keeps "do not stop your medicine without asking a doctor".
- **Separate crisis-support dialog** for self-harm messages, with localised EN, BN and Banglish wording.
- **AI triage second layer**, run in parallel with Guide answers. Ordered **Groq → Gemini failover** with attempt logs (`lib/orchestrator.ts`).
- **Safety evaluation**: 4 synthetic sets (474 cases, two written blind by independent agents) and a 17-case medication filter set. See `docs/SAFETY_EVALUATION.md`.
- **PCOS / PMOS Evidence Profile** (`core/cycle-intelligence.js`), shown in Health Analytics. It is deterministic and cited (2023 PCOS guideline, FIGO 2018, ADA 2026). It covers:
  - cycle statistics and >90-day gaps
  - self-logged hair growth and acne
  - verified labs, and trends that cross the printed range
  - missing exclusion tests
  - clinician questions with a copy button
- **Grounded AI Guide** (`core/knowledge.js`): 18 team-written source summaries with EN, BN and Banglish retrieval. Inline `[K1]` citations, invented references stripped, and source links restricted to allowlisted publisher domains.
- **PCOS → PMOS renaming** (The Lancet, May 2026) reflected in the knowledge base and the evidence panel.
- **Demo workspace** now has a fictional PCOS-like cycle history and androgen symptoms, so the evidence profile is meaningful in the demo.
- **Symptom chips** added: "Unwanted hair growth" and "Hair thinning".
- **Security**:
  - Git history scanned: no credentials found, no rotation needed.
  - RLS and function grants reviewed statically: every table has owner-only RLS, and all functions are revoked from PUBLIC.
  - CORS narrowed to this team's Vercel deployments.
- **Bug fixes**:
  - `live.js` shadows the global `URL` constructor, so URL parsing now uses `globalThis.URL`.
  - The evidence engine understands the database's `below/within/above` status values.
  - The service worker caches the new `core/` modules (cache v6).
  - The mobile build resolves `core/` from `mobile/` and ships the folder for offline use.

### Test results (this environment, 14 Dec 2026)

| Suite | Result | Type |
|---|---|---|
| `tests/safety/evaluate.mjs` | 4 sets 100% after tuning; medication filter 17/17. Blind first runs: 53.7% then 70.5% recall | Synthetic, deterministic |
| `tests/core-unit.mjs` | pass | Unit |
| `tests/cycle-intelligence.test.mjs` | 10 scenarios pass | Unit |
| `tests/orchestrator.test.ts`, `tests/guide-safety.test.ts` (Deno) | 7/7 pass | Mocked provider outages |
| `tests/live-guest.mjs` | pass | Browser (Chrome), guest, no backend |
| `tests/live-smoke.mjs` | pass, including citation links and blocking of untrusted hosts | Browser, mocked Supabase |
| `tests/live-safety.mjs` | pass, 8 cases | Browser, guest AI Guide dialog |
| `mobile/build-web.mjs` | builds; safety engine bundled | Build only (no APK, no device) |

**Not run here:**
- Live Supabase, Groq or Gemini calls: the project is paused, and outbound access to those hosts is blocked from this environment.
- The Android APK build and any physical-device tests.
- `evaluate-ai-triage.ts`, which needs a Groq key.

### Deployment status

- **Supabase project `sghdlolcsnujxwchacoh` is PAUSED.** Restore failed because the account owner already has 2 active free projects. **The Edge Function is not deployed**, and the live site's backend features are down until it is restored.
- **Not pushed to GitHub**: this Claude account has no GitHub link. The commits exist locally and are delivered as a patch/bundle file.
- **Vercel**: no change. It will deploy the preview automatically once the branch is pushed.

### Required manual actions

1. Restore Supabase: pause or delete one other free project under the owner's account, then press **Restore** on OvaCare-AI. Open the app daily to avoid another auto-pause before 21 December.
2. Push the commits: `git am` the patch, or pull from the bundle, then push `live-integration`.
3. Deploy the Edge Function `api`. It needs the new `core/` files and `lib/orchestrator.ts`. Use the Supabase CLI (`supabase functions deploy api`), or ask me to deploy it once the project is active.
4. Optional: run `tests/safety/evaluate-ai-triage.ts` with the Groq key and add the numbers to `docs/SAFETY_EVALUATION.md`.
5. In Supabase Auth settings, turn on leaked-password protection. This is a dashboard setting with no SQL equivalent.

### Architectural decisions

- **Deterministic first.** Safety, cycle statistics, thresholds and range checks are code with tests. Models explain, converse and transcribe.
- **One `core/` source of truth** for browser, Android and server. CI fails on drift (`scripts/sync-core.mjs --check`).
- **Blind evaluation by independent agents**, with first-run results preserved, so the team can quote honest numbers.
- **Keep the "PCOS" label with "PMOS" alongside**, because Bangladeshi patients and clinicians still mostly use PCOS.

### Known limitations

- Rule recall on new phrasing was about 70%. Layer 2 needs a live measurement.
- Knowledge snippets and safety labels await clinician review.
- The evidence profile cannot yet record years since menarche, so it uses the adult range and says so.
- Hormonal contraception is not yet a profile field.

### Remaining (prioritised)

1. Deploy and live-verify once Supabase is restored: Guide with citations, AI triage, advisors.
2. Doctor Visit Summary: include evidence-profile questions and lab trends in the doctor-ready PDF.
3. Daily care loop polish: weekly summary built from check-ins, evidence profile and plan adherence.
4. Business model documentation, plus subscription page copy that ties Plus to the evidence profile and longitudinal reports.
5. Android: CI APK build and a device checklist run.
6. Bangla review of new strings.

## 20 December — local ML navigation model

Trained a privacy-preserving multilingual Help Center tool finder; added a frozen artificial train/validation/test corpus, learned weights, deterministic trainer, per-question evaluation and tests. Raw held-out classification: 82/90; fixed exact-keyword baseline: 55/90. Suggestion gate: 55 correct, 2 incorrect, 33 abstentions. No clinical or backend changes. See [model method and limits](docs/TOOL_INTENT_MODEL.md).

## 20 December — report understanding

Visible verify-to-understand workflow, immediate local explanations for both labs and supported written findings, fictional X-ray demo, language selector, explicit optional basic AI analysis (Free limited quotas) and detailed Plus analysis; retained verification gate. See docs/REPORT_UNDERSTANDING.md.

### Report meaning, follow-up and viability (20 December)
- Combined overview, CBC-specific meaning and clinician discussion prompts, selected common hormone/iron/glucose contexts and written findings. Local no-inference explanation stays visible even if AI is unavailable. Three languages, no diagnosis or treatment advice.
- Free value and optional capped AI are explained in subscription comparison. Business documentation includes explicit cost sensitivity, validation metrics and proposed B2B sponsorship. No real customers, revenue or clinical validation claimed.
- Added synthetic unit and browser tests for in-range, out-of-range and uncertain readings.
