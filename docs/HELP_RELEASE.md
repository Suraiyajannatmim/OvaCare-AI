# Help Center, guided tour, manuals and walkthrough video — 19 December 2026

Prepared on `live-integration` from `b977cbf` for the Aethermind 2026 final (21 December 2026). The supplied local release has since been imported into both `main` and `live-integration` and deployed to [public production](https://ovacare-ai-bd.vercel.app/live.html?demo=1#help) on 19 December 2026. No database, Supabase function or subscription rule was changed. Frontend and Android GitHub Actions passed; live playback, captions, PDFs and the tour were checked. The original 1080p video is reconstructed by the Vercel build and verified byte-for-byte (see import note below).

## What changed

### New for first-time users
- **Guided tour** (`live-help.js`): seven short steps that cover the daily check-in, the dashboard cards, the four everyday areas, the grouped tools, the language switch and Help. It does not walk through all 12 features. It has Next, Back, Skip and Finish controls, Escape to close, a focus trap and a spotlight that follows scrolling and resizing. It starts once on each device, the first time Home opens, and never on the sign-in screen. You can replay it from Help or from Account. It is available in English and Bangla, on desktop and mobile.
- **Help & user guide** (`#help`): a search box covering all 12 features grouped into four categories (each with steps, notes and an “Open” shortcut), 8 FAQs, 8 troubleshooting answers and the safety limits with 999 guidance. It also holds the captioned walkthrough video and the English and Bangla PDF manuals.
- **Entry points**: a Help button in the top bar of every screen (it opens a dialog when signed out), Help & guide in the Account navigation group, a “New to OvaCare?” strip on Home, a Help card in Account and a “How OvaCare works” link on the sign-in screen.

### Existing features improved
- Home tools are grouped by goal (Track every day / Understand your health / Get care and stay well).
- The evidence profile now ends with **“What you can do next”**: add the questions to a visit summary, find a clinician, plan a lab-test follow-up, or log more periods when data are limited. The list of missing tests folds after three items.
- Confirmed report values show a **range bar** that places the value against the range printed on the same report. It is drawn only after verification, which keeps the verify-first rule.
- The AI Guide suggests first questions based only on conditions the user listed in her own profile.
- Supplement safety shows ingredients as checkable chips, uses a primary check button, scrolls to the results and gives warnings a distinct style. The rules and wording are unchanged.
- The desktop sidebar scrolls, so the Account group (Subscription, Account, Help) is reachable on short laptop screens.

### Deliverables in the repository
- `help/ovacare-walkthrough.mp4` (1920×1080, 30 fps, 3:33, H.264/AAC, −16 LUFS, soft English subtitles), `help/ovacare-walkthrough.en.vtt` and `help/ovacare-walkthrough-poster.jpg`.
- `help/OvaCare-User-Manual-EN.pdf` (42 pages) and `help/OvaCare-User-Manual-BN.pdf` (41 pages): annotated real screenshots in the matching interface language, the 12 features, example journeys, FAQ, troubleshooting, safety limits, clickable links and a QR code.
- `docs/video/` and `docs/manual/`: reproducible generation pipelines, the narration script and the SRT.

## Deployment requirements for future builds
1. Deploy the static frontend as usual. The changed and new files are `live.js`, `live.css`, `live-help.js`, `live-sw.js`, `README.md` and the `help/` folder (about 38 MB; the largest file is the 25 MB MP4). No environment variables, migrations or Edge Function deployments are needed.
2. The service-worker cache is bumped to `ovacare-live-shell-v8` and precaches `live-help.js`. Returning users get the new shell after their next online load.
3. Android: rebuild with `mobile/build-web.mjs`. It now copies `live-help.js` so the precache installs. The native app links Help media to `https://ovacare-ai-bd.vercel.app/help/…`, so `help/` must be deployed to that domain. Web builds use relative paths and also work on preview URLs.
4. CI: `.github/workflows/live-frontend-qa.yml` now also runs `tests/live-help.mjs` and `tests/live-sections.mjs` and uploads `help-mobile.png`.
5. Test suites open the app as returning users (`ovacare-tour-v1=done`), because the tour intentionally blocks clicks on a first visit.

## Remaining limitations
- Tour completion is a device preference stored in `localStorage`. It is not synced to the account, and private browsing may show the tour again.
- The narration is synthetic (Kokoro open-weight TTS, English only). Its pronunciation was checked through phoneme output, and its levels, silences and loudness were measured. **A person should still listen to the whole video before the final.** To use a human voice, replace the WAV files and re-run `audio.py` and `render.py`.
- The video and manuals show the guest demo and a mocked sign-up form. AI answers shown there are the demo’s earlier labelled, prewritten examples, not live Groq or Gemini output. Since the 19 December audit fixes, the guest demo shows knowledge-base summaries instead, so the video and manual screenshots of that one answer are now outdated (see `docs/AUDIT_FIXES_2026-12-19.md`). Doctor Finder screens show the app’s public directory listings.
- The Bangla interface still contains some English strings (for example lab result labels and some cycle-card labels), and these appear in Bangla manual screenshots. The Bangla help, tour and manual text should be reviewed by a native speaker.
- Medical content still needs clinical review, and the existing release gates in `PROJECT_STATUS.md` still apply.
- The video and manuals reflect the 19 December build. Re-run the pipelines after visible UI changes.
- Deno-based tests (`tests/guide-safety.test.ts`, `tests/orchestrator.test.ts`) and `tests/db/*.sql` were not run locally (Deno and a database were not available). No backend code was changed.

## GitHub import note

The supplied walkthrough MP4 is retained byte-for-byte as five Git-tracked binary parts. Run `node scripts/materialize-help-video.mjs` before serving locally. Vercel runs this via `vercel.json` and CI materializes it before browser tests. Original SHA-256: `a150c159d4abb7ca95e6660170272f955f01141c00db217237be15a83c6ff9ee`. The assembled asset remains `help/ovacare-walkthrough.mp4`.
