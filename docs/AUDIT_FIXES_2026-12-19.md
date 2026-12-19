# Audit fixes — 19 December 2026 (on top of `f89377a`)

These are the three approved fixes from the final independent audit, plus small accessibility corrections. Nothing in `core/` or `supabase/` changed. There are no new features, no changes to subscription rules, and no changes to the safety screening rules.

## 1. Root URL opens the integrated app
- `vercel.json`: `/` and `/index.html` now return a **307 (temporary) redirect** to `/live.html`.
- Legacy prototype pages (`chat.html`, `cycle.html` and the others) are still served unchanged. Their own “Home” links now lead to the integrated app.
- I checked the config with Vercel’s routing library (`@vercel/routing-utils`). It produces `^/$` and `^/index\.html$` → 307 `/live.html`, and every other path is served as before.
- **Not verifiable locally (no Vercel CLI login): whether Vercel keeps a query string through the redirect** (for example `/?demo=1`). Check it after deploying (see below).

## 2. Guest AI Guide answers from the knowledge base
Before this change, every guest question returned the same “Sample response — simulated” table. Now, in `live.js`:
- **How an answer is chosen** (`demoGuideAnswer`, used only by the guest demo’s `guide` route):
  - Generic words that caused false matches are removed (for example “কী”, “test”, “under”, “who”, “much”).
  - A small set of common Bangla and Banglish health terms is mapped to the knowledge base’s English keywords (for example হিমোগ্লোবিন, রক্তপাত, ব্যথা, mashik, betha).
  - The shared `retrieve()` from `core/knowledge.js` then runs with a minimum score of 3.
  - At most two summaries are shown. A second one is used only if it scores at least 60% of the first.
- **Sources:** each summary is shown verbatim with its `[K1]`/`[K2]` reference, and the sources list contains exactly those references.
- **Disclosure** in the chosen language (English, Bangla or Banglish):
  - the heading says “Guest demo answer — from OvaCare’s knowledge base, not live AI”
  - a closing note says the summaries are team-written from the cited sources and **still awaiting clinician review**, that the demo does not analyse the person’s situation, that it is not a diagnosis, and to call 999 for sudden or severe symptoms
  - the trust chip now reads “Guest demo · not live AI”
- **Low confidence:** if no summary passes the threshold, the reply says no matching summary was found and lists the topics it covers. No text or sources are shown.
- **Pregnancy:** general advice (for example PCOS food guidance) is not given for pregnancy questions. Only pregnancy warning signs, anaemia and the “ask your clinician about medicines” entry may answer; anything else is declined.
- **Safety order is unchanged.** The page’s rule-based screening still runs first. Urgent and self-harm messages show the emergency dialog and never reach the demo answer. If the screening marks a message as advisory, the same advisory note the live path uses (`advisoryNote`) is appended.
- **Signed-in mode is unaffected.** The client no longer adds its own retrieval to guest replies, because the guest route now returns the exact sources it used.
- **Help text updated** so it no longer calls demo answers “prewritten examples”: the Help Center (English and Bangla) and the guide’s sharing card. `docs/DEMO_SCRIPT.md` is updated to match.

## 3. “PCOS risk screening” → “PCOS symptom screening”
- This was the only occurrence, in the subscription feature list. That list was hard-coded English, so it now goes through the existing `tr()` translation function and has Bangla for every item (for example “প্রাথমিক PCOS উপসর্গ স্ক্রিনিং”).

## Accessibility (colour and underline only, no layout change)
- Report step labels changed from `#807488` (4.4:1 contrast) to `#71657a`.
- The “Suggested for your profile” label and the Help topic numbers use the primary plum instead of `#a2708e` (3.8–4.0:1).
- The two inline Help Center links (walkthrough download and footer) are now underlined.
- axe-core (WCAG 2 A/AA) across all 15 screens, in English on desktop and Bangla on mobile, reports **0 violations**. Before these fixes it reported 5 kinds of issue.

## Other
- The service-worker cache is bumped to `ovacare-live-shell-v9`, so offline copies pick up the new files.
- New tests, both added to CI:
  - `tests/guide-demo-eval.mjs`: 46 cases. 30 on-topic questions in English, Bangla and Banglish must use the expected knowledge-base entries; 16 unsupported questions must be declined with no sources. It also checks that references match sources, that there are no dosing sentences, and that 999 guidance is present.
  - `tests/live-guide-demo.mjs`: the real guide in the browser on desktop and mobile. It covers the disclosure, sources, Bangla and Banglish answers, decline with no sources, no dosing, and the emergency dialog appearing before any demo answer.
- `tests/live-safety.mjs`: one assertion updated to the new chip text.

## Verify after deployment
1. `https://ovacare-ai-bd.vercel.app/` and `/index.html` → 307 → `/live.html`.
2. `/?demo=1` → confirm whether you land on `/live.html?demo=1`. If the query string is dropped, judges see the sign-in screen with its “Try Demo” button. Either use the full `live.html?demo=1` link or add an explicit rule for it.
3. `/live.html?demo=1#guide`:
   - “Why is my hemoglobin low?” → anaemia summary plus a WHO source
   - “What is the capital of France?” → “no matching summary found”
   - “I am 8 weeks pregnant and bleeding heavily” → emergency dialog
4. Subscription → Free list shows “Basic PCOS symptom screening”, and in Bangla “প্রাথমিক PCOS উপসর্গ স্ক্রিনিং”.
5. `/chat.html` still loads (legacy page preserved).

## Remaining safety limitations (must be addressed before real-world clinical use)
- **Gaps in the rule-based screening** (confirmed in the audit, unchanged here). These are not flagged by the rules:
  - postpartum severe headache with blurred vision (a pre-eclampsia warning sign)
  - domestic violence
  - sexual assault

  In the guest demo, such messages get the knowledge-base reply or the “no matching summary” reply, not a crisis response. Fixing this needs changes to the shared `core/safety-core.js` and a matching Edge Function deployment. Bangladesh’s 24/7 toll-free helpline 109 (violence against women and children) and 999 are the appropriate referrals.
- **No clinical validation.** The screening rules are tuned on stored synthetic sets (100% there by regression), but recall was 70.5% on an earlier blind set. No clinical sensitivity has been established, and the extra AI triage layer exists only in signed-in mode.
- **The knowledge base** (18 entries, `kb-2026-12-14.1`) is team-written from cited sources and **awaiting clinician review**. Its summaries are English only; Bangla and Banglish users get Bangla or Banglish framing around English text.
- **The guest demo’s retrieval is keyword-based.** The 46-case evaluation passes, but unusual wording can still match a related rather than exact topic. Every answer is labelled “closest matching summaries”, and topics the knowledge base doesn’t cover are declined.
- **Some urgent phrasings in the evaluation set are intercepted by the safety screen in the browser before any demo answer** (for example Banglish “khub beshi blood jay”). This is intended and conservative.
- **Outdated media:** the walkthrough video and the PDF manuals still show the earlier canned demo answer for the AI Guide. Everything else in them is unchanged. The Help Center explicitly labels the earlier Guide scene and screenshot so users know why the current answer looks different.
- **Unchanged from the audit:** signed-in live AI, report text reading, share links and the database-side QA harness were not verified, and an independent security and clinical review is still pending.
