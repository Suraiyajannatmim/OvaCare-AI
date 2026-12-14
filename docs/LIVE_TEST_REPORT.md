# Live backend test report — 14 December 2026

**Target:** project `sghdlolcsnujxwchacoh`, Edge Function `api` **version 14** (identical to commit `d1b578b`), tested before the Stage 1 deployment.

**Method:** the team's database-side QA harness (`qa` schema, via `pg_net`) called the real Supabase Auth, the Edge Function and Groq/Gemini as the **synthetic** accounts `qa.*@example.com`. Database isolation was tested inside one transaction, switching to the `authenticated` and `anon` roles with forged JWT claims, then rolled back (`tests/db/cross-user-isolation.sql`).

No real user's data was read or changed. All lab values below are synthetic.

## Authentication

| Test | Result |
|---|---|
| Password sign-in, Free QA account | 200, token issued |
| Password sign-in, Plus QA account | 200, token issued |
| AI Guide call without a token | 401 `not_authenticated` |

## AI providers (live)

| Test | Result |
|---|---|
| `status` provider discovery | Gemini configured (working model `gemini-3.5-flash-lite`). Groq chat `openai/gpt-oss-120b`, vision `qwen/qwen3.8-27b`. |
| AI Guide, normal question | 200, answered by `groq:openai/gpt-oss-120b` |

## Safety on version 14 (before Stage 1) — confirms the reported bugs

| Message | Version 14 result | Expected |
|---|---|---|
| I am bleeding heavily | not flagged (`safety_flag: none`) | emergency |
| I feel like ending it all | not flagged | crisis |
| তলপেটে প্রচণ্ড ব্যথা | not flagged | emergency |
| My period fits my usual pattern. Is that good? | **flagged as emergency** | none |

The Stage 1 safety engine fixes all four in unit and browser tests. Live confirmation is pending deployment of the new function.

## Report analysis (live, synthetic 8-test panel: CBC, TSH, prolactin, testosterone, HbA1c, vitamin D)

| Step | Result |
|---|---|
| Extraction (`extract`, text path) | 200, `groq_text` / `gpt-oss-120b`, classified as `lab_report`. **8 of 8 values correct**: names, codes, values, units and reference ranges. Collection date parsed from DD/MM. Units normalised (×10⁹/L → 10³/µL). |
| Before verification | 0 observations, report `needs_review` |
| Verify while values pending | **blocked** (`values_pending_review:8`) |
| Patient confirms 8 values, then verifies | 8 observations; range status correct for all 8 (HbA1c, testosterone, TSH above; haemoglobin, vitamin D below; 3 within). Report `verified`. |
| Explanation, English and Bangla | 200; 8 items each; tied to the verification record; no doses or medicine instructions; disclaimer present |

**Weakness found:** every extracted value reported confidence 0.95, so confidence is not discriminative yet. Cross-model consensus and disagreement checking remains the stronger signal.

## Database isolation (live, user A = Free, user B = Plus with 5 reports)

All 16 checks passed:
- A sees **0** of B's reports, lab values, AI messages, daily logs and report files.
- A's update of B's logs affects 0 rows.
- These attempts were **blocked**:
  - self-upgrade to Plus
  - forging a verified lab value
  - verifying B's report
  - reading share tokens, billing config, private AI usage or the QA harness
- `anon` cannot read profiles, lab values or the doctor directory.

## Supabase security advisor (14 December 2026)

| Finding | Assessment |
|---|---|
| RLS enabled, no policy: `billing_config`, `push_worker_config`, `visit_summary_shares` | Intentional: service-role-only tables, with all grants revoked from `anon` and `authenticated` (verified live) |
| 4 SECURITY DEFINER report RPCs executable by `authenticated` | Intentional: each checks ownership (cross-user verify blocked, above) |
| Mutable `search_path` on `qa.*` functions | QA harness only. The schema has no grants to API roles, but it holds a shared test password in function source. **Recommendation:** drop the `qa` schema after the competition. |
| Leaked password protection disabled | **Manual:** enable it in Auth settings |

## Operational change made

AI fair-use limits changed from 10/100 to **8/30** Guide messages a day (Free/Plus), via migration `fair_use_ai_limits`. The reason is in `docs/BUSINESS_MODEL.md`.
