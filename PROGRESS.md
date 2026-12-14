# OvaCare AI — development progress

Competition: Aethermind 2026, 21 December 2026. Branch: `live-integration`. This file is updated after each stage. The earlier release notes are kept in `PROJECT_STATUS.md`.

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
