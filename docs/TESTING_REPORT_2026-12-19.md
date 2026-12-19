# Testing and verification report — 19 December 2026

Environment: Linux, Node 22.23, Python 3.13, Playwright Chromium 1.63 (headless) and Google Chrome for codec playback, with the site served locally by `python3 -m http.server 8080` from the repository root. The guest demo and mocked services were used throughout, with fictional data only. No production systems were contacted.

## Automated suites

| Suite | Result | Notes |
|---|---|---|
| `scripts/sync-core.mjs --check` | Pass | core in sync |
| `tests/safety/evaluate.mjs` | Pass | unchanged from baseline: 100% recall and specificity on the stored (already tuned) regression sets; medication filter 17/17 |
| `tests/core-unit.mjs` | Pass | safety, retrieval, citations |
| `tests/cycle-intelligence.test.mjs` | Pass | 9 scenarios |
| `tests/care-loop.test.mjs` | Pass | 9 scenarios |
| `tests/native-reminders.test.mjs` | Pass | 3/3 |
| `tests/live-smoke.mjs` | Pass | registration, profile, report verification gate, AI Guide (mocked backend) |
| `tests/live-guest.mjs` | Pass | guest isolation, Free gate, simulated Plus, bilingual PDF |
| `tests/live-safety.mjs` | Pass | 8 urgent/false-positive cases |
| `tests/live-clinician-view.mjs` | Pass | shared summary view |
| `tests/live-checkin.mjs` | Pass | check-in, mobile fit, escalation |
| **`tests/live-help.mjs` (new)** | Pass | covers the items listed below |
| **`tests/live-sections.mjs` (new)** | Pass | 120 checks covering every section and navigation entry on desktop 1280×800 and mobile 390×844 in English and Bangla, with no page errors, failed loads or horizontal overflow |
| `tests/live-offline.mjs` | Pass | service worker v8 boots the demo offline |
| `tests/native-visit-pdf.mjs` | Pass | A4 bilingual native PDF |
| `tests/evidence-screenshot.mjs 390` | Pass | exit 0 |
| `tests/public-release-smoke.mjs` (against localhost) | Pass | 11/11 HTTP checks |
| `mobile/build-web.mjs` | Pass | bundle includes Help; all 17 precache files present |
| Deno tests and `tests/db/*.sql` | Not run | Deno and a database were not available; no backend changes |

`tests/live-help.mjs` covers:
- the tour on first visit, the focus trap, spotlight alignment, Back/Next/Finish, persistence across reload, and restart from Help and from Account (Escape and “Not now” both close it)
- the topbar launcher, the Help Center (12 features, 4 categories, 8 FAQs, 8 troubleshooting answers, safety text) and its search, including the empty state
- the feature shortcuts and the sidebar entry
- the tour and Help in Bangla on mobile
- the signed-out help dialog (no tour, no feature shortcuts)
- the published help assets (MP4 `ftyp`, VTT header, PDF signatures)

All existing suites passed both before and after the changes. The only change to them is an init script that marks the tour as completed.

## Manual and visual verification
- **Tour and Help Center** were reviewed in screenshots on desktop and mobile, in English and Bangla. The spotlight follows its targets and the popover fits a 390 px screen.
- **Improved screens** were reviewed in screenshots: Home tool groups, evidence-profile next steps, report range bars, AI Guide suggestions and supplement chips.
- **Video**
  - Stills were decoded from the final MP4 at 22 timestamps and reviewed, covering readability, framing, labels, captions and transitions. Preview stills were reviewed before encoding.
  - ffprobe: 1920×1080, 30 fps, 212.8 s, H.264, AAC 48 kHz stereo and a mov_text subtitle track.
  - EBU R128: −16.0 LUFS integrated, −1.4 dBFS peak.
  - Each narration clip was checked for speaking rate (108–190 wpm), clipping and gaps (no internal silence over 0.6 s).
  - It plays in Google Chrome from the Help Center (`readyState` 4, 43 caption cues).
- **Audio**: the narration was not listened to by a person during this check. Pronunciation of acronyms, numbers and the URL was verified from the TTS phonemes.
- **Manuals**: all pages of both PDFs were rendered and reviewed. Annotated figures were spot-checked at 160% zoom. Each PDF has 3 external links, 32 internal contents links, an outline and a document title. Figures in the Bangla manual use the Bangla interface.
- **Safety and privacy**: no change to safety rules, urgent dialogs, consent, sharing, subscription gates or data access. All media contain fictional data only.
