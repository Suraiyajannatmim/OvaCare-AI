# PROJECT_PROGRESS — product upgrade, 20 December 2026

Branch `claude/final-polish`, based on `live-integration` at `360d07e`. Read this file to pick the work up again.

## Status by phase
| Phase | Status | Where |
|---|---|---|
| 1. Repository inspection and audit | Done | docs/AUDIT_2026-12-20.md |
| 2. Critical safety fixes (medicine checker, AI Guide claims, cycle honesty) | Done | core/medicine-safety.js, core/cycle-view.js, supabase/functions/api/routes/guide.ts |
| 3. UI/UX: Cycle, Home, navigation, subscription, Bangla strings | Done (focused redesign; older pages keep their existing layout) | live.js, live.css |
| 4. Report scanning (quality, camera, duplicates, labels) and medicine checker | Done | live.js, core/image-quality.js |
| 5. Consultations and the Care subscription | Done (demo providers; real onboarding, video calls and payouts not built) | supabase/migrations/20261220120000_*, routes/consult.ts, core/consult-rules.js, core/pricing.js |
| 6. Business model and financial model | Done | docs/business/ |
| 7. Privacy and security | Review done; headers added; legal items open | docs/PRIVACY_SECURITY_REVIEW.md, vercel.json |
| 8. End-to-end testing | 32 checks pass | docs/testing/test-run-2026-12-20.log |

## Commits on this branch (oldest first)
1. Medicine checker rebuild
2. Cycle tracker simplification
3. Report scanning pre-checks
4. Care tier and consultations (migration, route, UI)
5. Section sweep update
6. Home redesign
7. Bangla strings
8. Business model, migration guide, security review, env template
9. Docs, help entry, CI, screenshots (final commit)

## How to run the tests locally
```bash
npm install --no-save --package-lock=false playwright@1.51.1 && npx playwright install chromium
node scripts/materialize-help-video.mjs && python3 -m http.server 8080 --bind 127.0.0.1 &
node tests/medicine-safety.test.mjs && node tests/cycle-view.test.mjs && node tests/image-quality.test.mjs && node tests/consult-rules.test.mjs
node tests/live-medicine-checker.mjs && node tests/live-cycle-tracker.mjs && node tests/live-report-prechecks.mjs && node tests/live-consultations.mjs
PGHOST=… PGUSER=postgres bash scripts/db-test.sh   # needs a disposable PostgreSQL 16
```
The CI workflow `.github/workflows/live-frontend-qa.yml` runs all of these, including a new Postgres service job.

## Known open items (next session)
See docs/ROADMAP.md. The top three are:
1. Apply the migration to a staging Supabase project and deploy `api` with `routes/consult.ts`.
2. Do a full Bangla copy pass on the older pages.
3. Get legal review of data residency under PDPO 2025.
