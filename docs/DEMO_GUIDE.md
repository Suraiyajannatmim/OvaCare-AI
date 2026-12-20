# Competition demo guide — "Nadia's month" (about 7 minutes)

Use the **guest demo** ("Try Demo — no account needed"). It needs no network after the first load, uses only fictional data and never calls an AI provider, so it is the safest primary path. Say clearly at the start: *"Everything you see in the demo is fictional data; doctors are labelled demo profiles; payments are simulated."*

**Persona:** Nadia, 24, Dhaka. Her periods have been irregular for a year (her cycles range from 51 to 98 days), with acne and fatigue. She was told to "check PCOS".

| # | Screen | Do | Say |
|---|---|---|---|
| 1 | Home | Point at the cycle card ("Irregular pattern", next period *between* two dates) and the four quick actions | "Home answers: how am I, where am I in my cycle, what's next, and how do I get help — 999 is one tap away." |
| 2 | Cycle → Insights | Tap **Cycle**, then **Insights** | "For irregular cycles we never fake a single date. We show the honest range from her own history, flag the >90-day gap and say when to see a doctor. Not for contraception." |
| 3 | Cycle → History | **Add a missed period**, then save | "Logging is two taps; missed periods can be added any time." |
| 4 | Reports | **Reports → Open sample report** | "AI reads the report, but nothing is explained until *she* confirms each value against the original. Uncertain values are highlighted; ranges come only from the printed report." |
| 5 | Verify → Understand | **Confirm all & see explanation** | "Plain-language, Bangla or English, sourced, never a diagnosis." |
| 6 | Medicine check | More → **Medicine check**: type `Napa`, add; type `N-MAX`, add | "We identified a Bangladeshi brand, then caught a real risk — both contain paracetamol." |
| 7 | | Type `Zorblaxin` → **Add as unidentified item** | "Unknown medicine? We say so. It is never marked safe. Missing information is not evidence of safety." |
| 8 | Subscription | More → **Subscription** → **Choose Care** → **Simulate payment** | "Care is ৳599 a month and includes one doctor consultation each month. Our model shows why ৳199 with a doctor would lose money." |
| 9 | Consultations | **Book my included consultation** → pick Demo Doctor A → day → time → share her confirmed CBC → **Confirm booking** | "Credits are enforced on the server: no double booking, no double redemption; cancel 12 hours ahead and the credit comes back." |
| 10 | My appointments | Open **My private notes**, then **Simulate visit completed (demo)** | "After the visit she gets a summary and a follow-up reminder — the loop closes." |
| 11 | Language | Tap **বাংলা** | "Bangla-first, because 24% of Bangladeshi women use mobile internet versus 40% of men (GSMA 2024)." |

## Fallbacks
- **No internet at the venue:** the guest demo works offline after one earlier load (service worker). Open it once on the presenting device before the session.
- **Signed-in live AI fails:** stay in the guest demo. Its Guide answers come from the curated knowledge base and say so.
- **A screen misbehaves:** use the screenshots in `docs/screenshots/2026-12-20/` (before/after comparisons and full flows).

## Numbers to have ready
- **Unit economics:** Care contribution ≈ ৳238 per subscriber per month at a ৳400 payout and 60% redemption. It stays positive even at 100% redemption.
- **Expected case:** gross margin 34–36% from 10k users. Consumer-only break-even is about 430k users. Organisational seats (≈19.7k at 100k users) are the stated path. See `docs/business/BUSINESS_MODEL.md`.
- **Honesty line:** no paying users or signed doctors yet; the demo doctors are fictional.
