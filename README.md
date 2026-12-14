# OvaCare AI

**A women’s health companion for Bangladesh** — helping women understand their cycle, medical reports and the right next step for care, in English, বাংলা and Banglish.

| | |
|---|---|
| Team | PandaBloom |
| Competition | Aethermind 2026 National Innovation Challenge (BRAC University Computer Club) |
| Track | Medical and Healthcare |
| SDG alignment | SDG 3 — Good Health and Well-being, target 3.7 (universal access to sexual and reproductive health-care services, including information and education) |
| Business model (proposed) | Freemium |
| Live site | https://ovacare-ai-bd.vercel.app/ |

## Technical differentiators

- **Two-layer medical safety screen.** Instant EN / বাংলা / Banglish rules shared by guest, signed-in and server paths, plus a parallel AI triage check. It is measured on blind synthetic sets written by independent agents; see [Safety evaluation](docs/SAFETY_EVALUATION.md).
- **PCOS / PMOS Evidence Profile.** Deterministic cycle statistics and verified-lab interpretation, with every observation tied to the 2023 International PCOS Guideline, FIGO 2018 or ADA 2026, and a list of tests and questions for the clinician. No diagnosis and no probability scores.
- **Grounded AI Guide.** Answers draw on a curated, cited knowledge base, with links to the sources. Doses and medicine-change instructions are filtered out of every answer, and Groq → Gemini failover is automatic.
- **Verify-first medical reports.** AI transcribes and the patient confirms. Only confirmed values reach charts, explanations or the AI.

Architecture: [docs/AI_ARCHITECTURE.md](docs/AI_ARCHITECTURE.md) · Progress: [PROGRESS.md](PROGRESS.md)
| License | MIT |

![OvaCare home dashboard](docs/screenshots/home-desktop.png)

## Problem

Women’s health information in Bangladesh is fragmented. Lab reports use unfamiliar terminology, menstrual and hormonal concerns often go unexplained, specialist care is concentrated in major cities, and most reliable material is written in English. Many women aged 18–35 — especially outside Dhaka — are left guessing what a result means or which doctor to see.

## Proposed solution

OvaCare AI connects the pieces into one calm, multilingual companion:

- **Understand** — plain-language explanations of lab reports, cycle patterns and common conditions such as PCOS and thyroid problems.
- **Verify** — users confirm every value against their original report; explanations stay locked until all values match.
- **Navigate** — the right specialist, in person or online, with appointment preparation and a care pathway for women outside major cities.
- **Follow through** — report history, follow-up tests and reminders in one place.

OvaCare is designed for understanding and navigation. It does not diagnose, prescribe or replace a clinician.

## Target audience

Women aged 18–35 in Bangladesh, particularly those with limited access to specialist healthcare, those who find medical terminology difficult, and those more comfortable in Bangla or Banglish.

## SDG 3.7 alignment

Target 3.7 calls for universal access to sexual and reproductive health information and education. OvaCare provides cycle education, PCOS and hormonal-health information, report explanations in Bangla, and clear routes to gynecology and primary care — including for women outside major cities.

## Features (current frontend)

| Area | Page | What it shows |
|---|---|---|
| Home dashboard | `index.html` | Greeting, cycle overview, daily mood check-in, quick actions, upcoming care, wellness and more tools |
| Cycle tracker | `cycle.html` | Three sample months with period, spotting, estimated and selected states; day details; on-screen flow/symptom/mood logging; cycle history; when to see a doctor |
| AI Guide | `chat.html`, `guide.js` | Predetermined sample conversations in English, Bangla and Banglish across six topics; consent example for sharing a report and cycle history; links to related tools |
| Medical reports | `reports.html` | Upload area (interface only), six fictional reports, original printout beside a value-verification checklist (explanations stay locked until every value is confirmed as matching; mismatches are flagged on the checklist and the printout), results with units, reference intervals, range bars and English/Bangla explanations, doctor questions, next steps |
| Report timeline | `timeline.html` | Hemoglobin, white cell and platelet trends with honest axes and reference bands, latest/previous/change, nine chronological report cards with filters |
| Health assessment | `assessment.html` | Five-step questionnaire with progress, summary of the user’s own answers and an example care pathway (no scoring) |
| PCOS assessment | `pcos.html` | How PCOS is diagnosed, symptom checklist grouped by topic (no scoring), tests to discuss, living with PCOS, myths and facts |
| Find a doctor | `doctor.html` | Division, specialty and consultation filters over example listings, specialist guide, care pathway outside major cities, helplines, visit preparation checklist |
| Nutrition & supplements | `supplements.html` | Balanced plate, six key nutrients with local foods, meal ideas, supplement safety |
| Daily wellness | `wellness.html` | Water, sleep, movement and mood rings, on-screen check-in, weekly sleep chart, healthy habits |
| Follow-up & checkups | `followup.html` | Overdue, due-today, upcoming and completed items, filters, mark as done, calendar, reminder form (preview only) |
| Profile | `profile.html` | Example profile, health overview, language, reminders, privacy and AI Guide sharing, consent, accessibility (text size, reduce motion) |
| Health hub | `health.html` | Grouped access to every health tool |

`track.html` and `dashboard.html` redirect to the Cycle and Profile pages for older links.

### Screenshots

| | |
|---|---|
| ![Cycle tracker](docs/screenshots/cycle-desktop.png) | ![AI Guide with sharing switched on](docs/screenshots/ai-guide-desktop.png) |
| ![Medical reports](docs/screenshots/reports-desktop.png) | ![Verifying values against the original report](docs/screenshots/report-verify-desktop.png) |
| ![Report timeline](docs/screenshots/timeline-desktop.png) | ![Health assessment](docs/screenshots/assessment-desktop.png) |
| ![Find a doctor](docs/screenshots/doctor-desktop.png) | ![Nutrition and supplements](docs/screenshots/nutrition-desktop.png) |
| ![Follow-up and checkups](docs/screenshots/followup-desktop.png) | |

Mobile: [home](docs/screenshots/home-mobile.png) · [AI Guide in Bangla](docs/screenshots/ai-guide-mobile-bangla.png) · [report results](docs/screenshots/report-results-mobile.png) · [wellness](docs/screenshots/wellness-mobile.png) · [profile](docs/screenshots/profile-mobile.png)

## Current scope — static frontend only

Until the official development period opens (11 December 2026, 12:00 PM Bangladesh time), this repository contains **only a static frontend and documentation**, as required by the competition rules.

- HTML, CSS and SVG, plus presentation-only JavaScript (`prototype.js`, `guide.js`) for navigation, tabs, toggles, filters and predefined content.
- All cycle data, reports, conversations, providers, schedules and profile details are **fictional and predetermined**. Values, explanations and status labels are written in advance, not calculated.
- The AI Guide does not accept typed questions and is not connected to any AI model. Its consent switches illustrate a planned sharing control and share nothing.
- The report upload, photo and camera options are interface elements only: no file is opened, read, uploaded, extracted (no OCR) or stored.
- No backend, database, authentication, API calls, AI/ML models, analytics, cookies, browser storage, location services or notifications.
- Anything a user selects or types (mood, logs, checklists, reminder previews, settings) exists only on screen and disappears on reload.

### File structure

```
index.html            Home dashboard
cycle.html            Cycle tracker
chat.html, guide.js   AI Guide and its sample conversations
health.html           Health hub
reports.html          Medical reports
timeline.html         Report timeline
assessment.html       Health assessment
pcos.html             PCOS assessment
doctor.html           Find a doctor
supplements.html      Nutrition & supplements
wellness.html         Daily wellness
followup.html         Follow-up & checkups
profile.html          Profile and preferences
styles.css            Shared design system (colours, type, components, responsive rules)
prototype.js          Presentation-only interactions
favicon.svg           Site icon
docs/screenshots/     Screenshots used in this README
```

## Proposed future architecture (not implemented)

Planned for the official build window only, subject to the competition rules:

- Accounts with explicit, per-item consent controls and encrypted health records.
- Report text extraction with mandatory user verification of every value before any explanation is shown.
- A multilingual guide grounded in reviewed medical content, with safety checks and clear escalation to care.
- Reminder scheduling and a verified directory of providers.

None of this exists in the current code.

## Running locally

No build step or dependencies.

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly in a browser also works.

## Deploying on Vercel

1. Import the GitHub repository in Vercel.
2. Framework preset: **Other**. Build command: none. Output directory: repository root.
3. Deploy. Every push to the default branch redeploys automatically.

## Design system

- Colours: primary `#74518A`, secondary `#9874BB`, soft lavender `#EEE5F5`, soft pink `#F9E8E8`, background `#FAF7FB`, text `#30283B` / `#75687D`, border `#E9E0EF`. All text colour pairs meet WCAG AA contrast (4.5:1 or higher).
- System fonts with Bangla fallbacks; no external font requests.
- Hand-coded SVG line icons; emoji only for mood selection.
- Desktop sidebar and mobile bottom tab bar; layouts tested at 360, 375, 390, 414, 768, 1024 and 1440 px.

## Accessibility

Skip link, visible focus styles, labelled controls, `aria-current` navigation, `aria-pressed`/`aria-checked` states, tab keyboard navigation, text alternatives for charts (including data tables), status shown with text and symbols rather than colour alone, touch targets of at least 44 px on mobile (inline text links excepted), and support for reduced motion.

## Testing

Automated browser checks (Playwright with Chromium) cover every page at seven widths for horizontal overflow and script errors, unique IDs, working internal links and anchors, accessible names, absence of network/storage APIs and external resources, and each interactive feature (cycle navigation and logging, AI Guide topics, languages and consent states, report verification and language switching, timeline filters and test selector, assessment steps, PCOS checklist, doctor filters, nutrition tabs, water counter, follow-up filters and status changes, profile preferences).

## AI usage disclosure

Team PandaBloom directed the project concept, feature requirements, design decisions and final review. ChatGPT (OpenAI) and Claude (Anthropic) were used to assist with design, frontend coding, content, testing, documentation and pitch preparation.

The current frontend uses no live AI service. Visuals are application screenshots and code-based SVG graphics, not AI-generated images.

## Third-party tools and libraries

- None at runtime. The site uses system fonts and makes no external requests.
- Development and testing only: Playwright and Chromium (screenshots and automated checks), Python’s built-in HTTP server (local preview).

## Medical safety

- Content is educational and written to support conversations with clinicians, not replace them.
- No diagnoses, risk scores, prescriptions or supplement doses.
- Reference intervals are shown as the lab’s own and noted to vary between laboratories.
- Questionnaires summarise the user’s own answers and never calculate risk; the PCOS page states that a checklist cannot confirm or rule out PCOS.
- Urgent-care guidance appears wherever serious symptoms are discussed, including Bangladesh’s national emergency number (999) and the Shastho Batayon health helpline (16263).
- Every page carries the notice: *“Illustrative health information and sample records. Not a substitute for professional medical advice.”*
- The sample explanations should be reviewed by a qualified clinician before public use.

## Privacy

The current site cannot collect data: no form submits anywhere, nothing is stored, and there are no network calls. A future version would require explicit consent for each type of data shared with the AI Guide, as illustrated on the AI Guide and Profile pages.

## Development history

The repository was created on 24 November 2026. Earlier experiments included Groq and Gemini API integrations, OCR and Supabase before the official build period. Since commit `34201d1` (30 November 2026), the current source tree has been frontend-only. The team has discussed repository eligibility with an organizer. Original commits remain available on the [history archive branch](https://github.com/Suraiyajannatmim/OvaCare-AI/tree/history-original-imports-2026-12-04), retained during the 4 December commit-title cleanup.

## License

MIT — see `LICENSE`.
