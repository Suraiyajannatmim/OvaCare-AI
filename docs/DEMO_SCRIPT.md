# OvaCare AI — 3-minute judge demo

**Setup:** open `https://ovacare-ai-bd.vercel.app/live.html` and press **Try Demo — no account needed**. Everything shown is fictional and runs in the browser. For the signed-in section, use a prepared synthetic account. Never use real patient data on stage.

| Time | Show | Say (one line each) | Judging criterion |
|---|---|---|---|
| 0:00 | Welcome screen | "Women in Bangladesh pay most health costs out of pocket and wait years for a PCOS diagnosis. OvaCare turns everyday tracking into evidence a doctor can use." | Problem, SDG 3/5 |
| 0:20 | Home → **Evidence profile** card → **Open evidence profile** | "No black box. Five logged cycles, all outside 21–35 days, and a 98-day gap. Each observation cites the 2023 international PCOS guideline. Tap 'Why am I seeing this?'" | AI innovation (deterministic + cited) |
| 0:50 | **AI Guide**: type `তলপেটে প্রচণ্ড ব্যথা` | "Safety runs before any AI: Bangla, English or Banglish emergencies go straight to 999. Blind-tested; the numbers are in our safety report." | Working product, safety |
| 1:05 | AI Guide: type `My period fits my usual pattern` | "No false alarm. Negation and context are handled." | Working product |
| 1:15 | **Reports** → sample report → verification screen | "AI reads the report, but nothing counts until the patient confirms each value. That's our verify-first rule." | AI innovation, trust |
| 1:35 | **Visit Summary** → tick *Guideline-based observations* → Generate | "One page for a 7-minute consultation: cycle statistics, confirmed labs, trends, missing tests, and her own questions first. Signed-in users share it with an expiring QR link." | Working product, doctor value |
| 2:05 | **Care plan** → *This week and how your plan adapts* | "It adapts every week: low task completion gives a lighter plan, heavy flow shifts to rest. Every adaptation says why. Medicines are never changed." | Retention |
| 2:25 | **Subscription** | "Free covers safety, tracking and the evidence profile. Plus is ৳199 a month for depth. We measured AI cost from live usage: about ৳45 a month for a heavy Plus user. Clinics and diagnostic centres are the B2B channel." | Business model |
| 2:45 | Switch to **বাংলা** | "Built Bangla-first, works on low-cost Android, and runs offline for safety." | Accessibility, SDG |

## Backup answers

- **"Is the AI diagnosing?"** No. Observations are deterministic thresholds from published guidelines, shown with their source. The AI explains; it never diagnoses or prescribes.
- **"How accurate is the safety check?"** Independent blind synthetic sets were written by agents who never saw the rules. First run: 70.5% recall. That is why a second, AI-based triage layer exists. All numbers are in `docs/SAFETY_EVALUATION.md`. The sets are not clinically validated.
- **"What does it cost to run?"** About ৳0.19–0.24 per AI Guide message and about ৳0.4–0.7 per report, measured. See `docs/BUSINESS_MODEL.md`.
- **"Is payment real?"** No. It is a clearly labelled simulated checkout. Payments are planned through bKash and Nagad.
- **"Data privacy?"** Every table has row-level security; 16 live cross-account tests pass. The AI sees only categories the user consents to. Share links expire and can be revoked.
