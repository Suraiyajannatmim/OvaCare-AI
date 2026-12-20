# Integrating this upgrade (for the reviewer with GitHub access)

You received three equivalent forms of the same work. Use **one**.

## A. Git bundle (preferred — keeps every commit)
```bash
git clone https://github.com/Suraiyajannatmim/OvaCare-AI.git && cd OvaCare-AI
git fetch /path/to/ovacare-final-polish.bundle claude/final-polish:claude/final-polish
git log --oneline live-integration..claude/final-polish     # review the commits
git push origin claude/final-polish                         # open a PR into live-integration
```

## B. Patch series
```bash
git checkout -b claude/final-polish origin/live-integration   # must be at 360d07e
git am /path/to/ovacare-final-polish.patch
```
If `live-integration` has moved on, use `git am -3` and resolve any conflicts. The likely ones are in `live.js` and `live.css`.

## C. Full project ZIP
A complete working tree with no `.git` folder and no `node_modules`. Use it only for inspection or a manual copy.

## Before merging
1. Run the CI workflow on the PR. It covers unit, browser and the new `database` job.
2. Apply the migration to **staging** and deploy the Edge Function. Follow `docs/MIGRATIONS.md` step by step, including rollback.
3. Use a Vercel preview to check: guest demo, Medicine check (`Napa` + `N-MAX`), Cycle tabs, Consultations (book, cancel), Subscription (Care checkout in sandbox).
4. Merge into `live-integration`. Promote to `main` and production only with the team's approval.

## Files added or changed (high level)
- `core/` — medicine-safety, cycle-view, image-quality, pricing, consult-rules (mirrored into `supabase/functions/api/core/` by `scripts/sync-core.mjs`).
- `live.js`, `live.css`, `live-help.js`, `live-sw.js` (cache v13), `vercel.json` (security headers).
- `supabase/migrations/20261220120000_care_plan_consultations.sql`, `supabase/functions/api/routes/consult.ts`, billing and guide route edits, `index.ts` router.
- `tests/` — 4 unit suites, 4 browser suites, `tests/helpers/mock-backend.mjs`, `tests/db/` (stub and SQL tests), fixtures. The `scripts/db-test.sh` harness.
- `docs/` — audit, demo guide, migrations, privacy review, roadmap, business model and workbook, screenshots, test log. `.env.example`.

The bundle was integrated on top of main 30cea7c, preserving the later actionable report explanation. The integrated frontend intentionally ships booking/Care in the guest demo only and does not require the hosted schema change.
