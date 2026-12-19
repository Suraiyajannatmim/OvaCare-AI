# Evidence reliability — final-round engineering upgrade (20 Dec 2026)

OvaCare's own local logic now has an auditable reliability layer in Health Analytics. No external AI or patient dataset is used by this layer. It does not diagnose, predict fertility, recommend treatment, or claim clinical accuracy.

## Code and user flow

- `core/evidence-reliability.js` exports the existing rolling-average estimate rule as a reusable function. The latest six intervals are considered; fewer than three, an interval outside 21–35 days, or a spread above seven days makes the estimator abstain. This preserves the **existing product policy**, not a newly validated clinical rule.
- The reliability panel compares a sequence of past confirmed period starts chronologically. Each held-out interval is predicted from earlier intervals only. It compares the rolling mean with a fixed 28-day reference and the last recorded interval, on **the same issued cases**. The screen never claims a personalized error score on fewer than three issued estimates. The existing forward estimate is not replaced by a new model.
- The current forecast remains withheld when bleeding episodes are inferred instead of confirmed; a past estimate is not recycled. The panel explains why, and separates retrospective recorded-date agreement from future accuracy.
- Evidence provenance checks the report ID, current version, verification ID and non-invalidated verification together. Home, analytics and the weekly care evidence context exclude unmatched observations. Data-load failure does not mean a patient has no verified results. This reinforces the existing database verify-first approach; no database migration or new database permission is involved.
- English and Bangla, responsive analytics card, no network call from the calculation. Offline shell version increased to 10.

## Reproducible benchmark

```sh
node tests/evidence-reliability.test.mjs
node scripts/sync-core.mjs --check
```

Synthetic data only, ten explicitly defined sequences. There are **49** test opportunities and **35** issued estimates, **14** withheld (coverage 71.4%). On the **35 matched issued cases**:

| Algorithm | Mean absolute error (days) |
|---|---:|
| Existing OvaCare rolling-average rule | 2.97 |
| Fixed 28-day reference | 3.31 |
| Last recorded interval | 2.97 |

The rolling average ties the most-recent-interval reference; it does not beat it. The irregular example with 5 opportunities produces zero estimates. Sudden changes can still produce large errors (e.g. 42 days for one synthetic outlier). The withheld cases do not disappear: coverage is reported separately. This is neither a clinical study nor a representative dataset, and the baseline is not a recommendation.

The provenance fixture supplies one eligible row and seven excluded rows (old version, revoked verification, pending report, wrong report, wrong verification, missing verification, demo-marked row). The seven are all excluded.

## Release gates and limitations

Local Node tests passed for the new suite, core synchronization, core units, cycle evidence, care loop, guest retrieval and reminders. Stored safety evaluation remains unchanged, including the known mismatch on one educational advisory. Browser test `tests/live-evidence-reliability.mjs` covers synthetic guest counts, refusal, bilingual text and overflow. The local environment lacked an executable Chromium binary; the actual Chromium browser regression ran successfully in [GitHub CI](https://github.com/Suraiyajannatmim/OvaCare-AI/actions/runs/50542153367) at commit `045ebcc`. All configured frontend suites passed, including the new reliability checks and 120 bilingual desktop/mobile section and navigation checks. No fresh clinical validation, patient data, new trained foundation model or Supabase deployment is implied.

For the final: open Health Analytics in the public guest demo after release. The fictional profile has variable cycles, so the audit shows coverage/abstention, not a misleading accuracy score. The actual benchmark is reproducible from this repository. Avoid claims that the model is clinically accurate or diagnoses PCOS.
