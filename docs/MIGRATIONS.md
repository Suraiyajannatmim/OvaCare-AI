# Database migrations — 20 December 2026 release

## New migration
`supabase/migrations/20261220120000_care_plan_consultations.sql`. It is **additive**: no table is dropped and no user row is modified. It does the following:

- `billing_config`: new columns `care_monthly_bdt` (599), `care_yearly_bdt` (5990), `consult_fee_bdt` (600), `consult_free_cancel_hours` (12).
- `subscriptions.plan` CHECK widened to `free | plus | care`. `billing_orders` gains `plan` (default `plus`) and `consultation_id`.
- New tables `clinicians`, `clinician_slots` and `consultations`. All have RLS on and no anon access.
  - Users can only read their own consultations and can update only `private_notes`.
  - Bookings, cancellations and reschedules go only through `service_role` functions.
- Unique indexes `consultations_one_active_per_slot` and `consultations_one_credit_per_cycle` prevent double booking and double redemption, even under concurrency.
- `billing_state` is replaced and stays **backward compatible**: `plan` is still `'plus'` for both Plus and Care, so every existing Plus gate keeps working. New fields: `tier`, `pricing.care_*`, `pricing.consult_fee` and `consultation{included,used,remaining,window_start,window_end,renews_at}`.
- `billing_checkout(uuid,text)` is replaced by `billing_checkout(uuid,text,text default 'plus')`, and the Edge route passes `p_plan`. `billing_simulate` now activates the plan stored on the order.
- New functions: `consult_book`, `consult_cancel`, `consult_reschedule`, `consult_demo_complete` (only when `demo_enabled`), `consult_seed_demo_slots`, `consult_credit_window`. There is also a view `consult_payout_summary` (service role only).
- Four **fictional** demo clinicians are inserted with `is_demo = true` and `verification_status = 'demo'`. A CHECK constraint stops demo rows from ever being marked verified.

## Verify before deploying
```bash
# Disposable local Postgres 16 with Supabase stubs: applies ALL migrations and runs tests/db/*.test.sql
PGHOST=/tmp/pg PGPORT=5433 PGUSER=postgres scripts/db-test.sh
```
Result on 20 Dec 2026: 18 migrations applied, and both DB test blocks passed:
- Consultation rules (free gate, Care checkout, credit booking, double redemption, double booking, cross-user cancel, reschedule, early and late cancel, pay-per-visit order, overlap, foreign report share, lead time, expiry).
- RLS (cross-user read and write blocked, status not writable, RPCs service-role only, owner notes editable).

## Deploy order (needs project-owner approval; production was not touched)
1. Take a backup or PITR marker in the Supabase dashboard.
2. Apply the migration to a **branch or staging** project first: `supabase db push` or the SQL editor.
3. Deploy the Edge Function, which now includes `routes/consult.ts` and the billing change: `supabase functions deploy api`.
4. Deploy the frontend (Vercel preview from the branch).
5. Smoke test with a synthetic account. In the authorised QA environment only, run `update billing_config set demo_enabled = true`.

The frontend works with the old backend too: if `tier` is missing it falls back to `plan`. **Consultations need both the migration and the new route.** Without them, the Consultations page shows "Consultations unavailable" and nothing else is affected.

## Rollback
Run this in one transaction **only if no real Care subscriptions or consultations exist**. Check first with `select count(*) from consultations where not is_demo`.
```sql
begin;
drop view if exists public.consult_payout_summary;
drop function if exists public.consult_book(uuid,uuid,text,boolean,text,uuid[]), public.consult_cancel(uuid,uuid),
  public.consult_reschedule(uuid,uuid,uuid), public.consult_demo_complete(uuid,uuid), public.consult_seed_demo_slots(),
  public.consult_credit_window(timestamptz,timestamptz);
drop table if exists public.consultations, public.clinician_slots, public.clinicians;
update public.subscriptions set plan = 'plus' where plan = 'care';          -- keep paid access
alter table public.subscriptions drop constraint subscriptions_plan_check;
alter table public.subscriptions add constraint subscriptions_plan_check check (plan in ('free','plus'));
drop function if exists public.billing_checkout(uuid,text,text);
-- Re-create the previous billing_state, billing_checkout(uuid,text) and billing_simulate bodies
-- from supabase/migrations/20261211135745_freemium_subscription_sandbox.sql (copy those three
-- CREATE FUNCTION statements plus their REVOKE/GRANT lines and run them here).
alter table public.billing_orders drop column if exists consultation_id;
-- billing_orders.plan and the new billing_config columns are harmless and can stay.
commit;
```
Then redeploy the previous Edge Function bundle and frontend commit (`360d07e`).

**Integration decision:** do not apply this migration or deploy the new Edge Function to the production project before a separate hosted staging run, security review, owner approval and backup. The integrated frontend isolates Care checkout and consultation booking to the fictional guest workspace. Signed-in Free/Plus use the existing backend.
