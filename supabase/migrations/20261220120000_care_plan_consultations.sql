-- OvaCare Care tier + doctor consultation booking with monthly credits.
-- Additive and backward compatible: billing_state keeps returning plan='plus' for both Plus and
-- Care (Care includes everything in Plus) and adds tier/consultation fields. No existing data is
-- modified except widening CHECK constraints. Rollback: see docs/MIGRATIONS.md.
-- Demo clinicians are fictional, flagged is_demo=true and verification_status='demo'.

-- 1. Pricing configuration -------------------------------------------------------------------
alter table public.billing_config
  add column if not exists care_monthly_bdt integer not null default 599 check (care_monthly_bdt > 0),
  add column if not exists care_yearly_bdt integer not null default 5990 check (care_yearly_bdt > 0),
  add column if not exists consult_fee_bdt integer not null default 600 check (consult_fee_bdt > 0),
  add column if not exists consult_free_cancel_hours integer not null default 12 check (consult_free_cancel_hours between 0 and 72);

alter table public.subscriptions drop constraint if exists subscriptions_plan_check;
alter table public.subscriptions add constraint subscriptions_plan_check check (plan in ('free','plus','care'));
alter table public.billing_orders add column if not exists plan text not null default 'plus';
alter table public.billing_orders drop constraint if exists billing_orders_plan_check;
alter table public.billing_orders add constraint billing_orders_plan_check check (plan in ('plus','care','consult'));
alter table public.billing_orders add column if not exists consultation_id uuid;

-- 2. Clinicians, slots, consultations -------------------------------------------------------
create table if not exists public.clinicians (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (length(display_name) between 3 and 120),
  specialty text not null check (specialty in ('gynecology','endocrinology','general_medicine','nutrition')),
  qualifications text not null default '',
  registration_body text not null default 'BMDC',
  registration_no text,
  verification_status text not null default 'pending' check (verification_status in ('demo','pending','verified','suspended')),
  verified_at timestamptz,
  is_demo boolean not null default false,
  languages text[] not null default array['bn','en'],
  modes text[] not null default array['video','audio'],
  fee_bdt integer not null default 600 check (fee_bdt > 0),
  payout_bdt integer not null default 400 check (payout_bdt >= 0),
  bio text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (is_demo or verification_status <> 'demo'),
  check (not is_demo or verification_status = 'demo')
);
create table if not exists public.clinician_slots (
  id uuid primary key default gen_random_uuid(),
  clinician_id uuid not null references public.clinicians(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  status text not null default 'open' check (status in ('open','booked','blocked')),
  unique (clinician_id, starts_at)
);
create index if not exists clinician_slots_open_idx on public.clinician_slots (starts_at) where status = 'open';

create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  clinician_id uuid not null references public.clinicians(id),
  slot_id uuid not null references public.clinician_slots(id),
  starts_at timestamptz not null,
  mode text not null check (mode in ('video','audio')),
  status text not null default 'booked' check (status in ('booked','completed','cancelled','cancelled_late','no_show')),
  payment_type text not null check (payment_type in ('credit','pay_per_visit')),
  payment_status text not null default 'not_required' check (payment_status in ('not_required','demo_paid','paid','refund_due','refunded')),
  credit_cycle_start timestamptz,
  fee_bdt integer not null default 0,
  payout_bdt integer not null default 0,
  concern text check (concern is null or length(concern) <= 500),
  shared_report_ids uuid[] not null default '{}',
  private_notes text check (private_notes is null or length(private_notes) <= 2000),
  visit_summary text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  check (payment_type <> 'credit' or credit_cycle_start is not null)
);
-- A slot can hold only one active booking; one credit per user per billing month.
create unique index if not exists consultations_one_active_per_slot on public.consultations (slot_id) where status = 'booked';
create unique index if not exists consultations_one_credit_per_cycle on public.consultations (user_id, credit_cycle_start)
  where payment_type = 'credit' and status in ('booked','completed','no_show','cancelled_late');
create index if not exists consultations_user_idx on public.consultations (user_id, starts_at desc);

alter table public.clinicians enable row level security;
alter table public.clinician_slots enable row level security;
alter table public.consultations enable row level security;
revoke all on public.clinicians, public.clinician_slots, public.consultations from public, anon, authenticated;
grant select on public.clinicians, public.clinician_slots, public.consultations to authenticated;
grant update (private_notes) on public.consultations to authenticated;
grant all on public.clinicians, public.clinician_slots, public.consultations to service_role;
create policy clinicians_read on public.clinicians for select to authenticated using (active and verification_status in ('demo','verified'));
create policy slots_read on public.clinician_slots for select to authenticated using (status = 'open' and starts_at > now());
create policy consultations_owner_read on public.consultations for select to authenticated using ((select auth.uid()) = user_id);
create policy consultations_owner_notes on public.consultations for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 3. Billing state with tier and consultation credits ------------------------------------------
create or replace function public.consult_credit_window(p_activated timestamptz, p_now timestamptz default now())
returns tstzrange language sql stable set search_path = '' as $$
  with m as (select (extract(year from age(p_now, p_activated)) * 12 + extract(month from age(p_now, p_activated)))::int as n)
  select tstzrange(p_activated + make_interval(months => m.n), p_activated + make_interval(months => m.n + 1), '[)') from m
$$;

create or replace function public.billing_state(p_user uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.subscriptions; c public.billing_config; used int; tier text; effective text; win tstzrange; credits_used int := 0;
begin
  insert into public.subscriptions(user_id) values (p_user) on conflict do nothing;
  update public.subscriptions set status = 'expired' where user_id = p_user and plan in ('plus','care') and expires_at <= now() and status <> 'expired';
  select * into s from public.subscriptions where user_id = p_user;
  select * into c from public.billing_config where id = 1;
  select coalesce(count, 0) into used from private.ai_usage where user_id = p_user and kind = 'chat' and usage_day = (now() at time zone 'UTC')::date;
  tier := case when s.plan in ('plus','care') and s.expires_at > now() and s.status in ('active','cancelled') then s.plan else 'free' end;
  effective := case when tier = 'free' then 'free' else 'plus' end;  -- backward compatible gate
  if tier = 'care' then
    win := public.consult_credit_window(s.activated_at);
    select count(*) into credits_used from public.consultations
      where user_id = p_user and payment_type = 'credit' and credit_cycle_start = lower(win) and status in ('booked','completed','no_show','cancelled_late');
  end if;
  return jsonb_build_object(
    'plan', effective, 'tier', tier,
    'subscription', to_jsonb(s) - 'user_id',
    'pricing', jsonb_build_object('monthly', c.monthly_bdt, 'yearly', c.yearly_bdt, 'care_monthly', c.care_monthly_bdt, 'care_yearly', c.care_yearly_bdt, 'consult_fee', c.consult_fee_bdt),
    'demo_enabled', c.demo_enabled,
    'consultation', case when tier = 'care' then jsonb_build_object('included', 1, 'used', credits_used, 'remaining', greatest(0, 1 - credits_used),
        'window_start', lower(win), 'window_end', upper(win), 'renews_at', case when upper(win) <= s.expires_at then upper(win) end)
      else jsonb_build_object('included', 0, 'used', 0, 'remaining', 0) end,
    'usage', jsonb_build_object('chat_used', least(coalesce(used, 0), case when effective = 'plus' then c.plus_chat_limit else c.free_chat_limit end),
      'chat_limit', case when effective = 'plus' then c.plus_chat_limit else c.free_chat_limit end, 'free_chat_limit', c.free_chat_limit, 'plus_chat_limit', c.plus_chat_limit));
end $$;

drop function if exists public.billing_checkout(uuid, text);
create function public.billing_checkout(p_user uuid, p_cycle text, p_plan text default 'plus') returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare c public.billing_config; o public.billing_orders; st jsonb;
begin
  st := public.billing_state(p_user);
  select * into c from public.billing_config where id = 1;
  if not c.demo_enabled then raise exception 'Demo checkout disabled'; end if;
  if p_cycle not in ('monthly','yearly') then raise exception 'Invalid billing cycle'; end if;
  if p_plan not in ('plus','care') then raise exception 'Invalid plan'; end if;
  if st->>'tier' = p_plan then raise exception 'This plan is already active'; end if;
  if st->>'tier' = 'care' and p_plan = 'plus' then raise exception 'Downgrade takes effect at renewal'; end if;
  update public.billing_orders set status = 'expired' where user_id = p_user and status = 'pending';
  insert into public.billing_orders(user_id, billing_cycle, amount_bdt, plan)
    values (p_user, p_cycle, case when p_plan = 'care' then (case when p_cycle = 'monthly' then c.care_monthly_bdt else c.care_yearly_bdt end)
                                  else (case when p_cycle = 'monthly' then c.monthly_bdt else c.yearly_bdt end) end, p_plan)
    returning * into o;
  return to_jsonb(o) - 'user_id';
end $$;

create or replace function public.billing_simulate(p_user uuid, p_order uuid, p_method text) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare o public.billing_orders; s public.subscriptions;
begin
  if not exists (select 1 from public.billing_config where id = 1 and demo_enabled) then raise exception 'Demo checkout disabled'; end if;
  if p_method not in ('bkash','nagad','card') then raise exception 'Invalid demo method'; end if;
  perform public.billing_state(p_user);
  select * into s from public.subscriptions where user_id = p_user for update;
  select * into o from public.billing_orders where user_id = p_user and id = p_order and plan in ('plus','care') for update;
  if not found then raise exception 'Order not found'; end if;
  if o.status = 'paid' then return public.billing_state(p_user); end if;
  if o.status <> 'pending' or o.expires_at <= now() then raise exception 'Order expired'; end if;
  if s.plan = o.plan and s.expires_at > now() then raise exception 'This plan is already active'; end if;
  update public.billing_orders set status = 'paid', paid_at = now(), payment_method = p_method where id = o.id;
  -- Upgrade Plus→Care starts a new billing period now (demo: no proration; documented).
  update public.subscriptions set plan = o.plan, status = 'active', billing_cycle = o.billing_cycle, preferred_cycle = o.billing_cycle,
    activated_at = now(), expires_at = now() + case when o.billing_cycle = 'monthly' then interval '1 month' else interval '1 year' end, payment_mode = 'demo'
    where user_id = p_user;
  return public.billing_state(p_user);
end $$;

-- 4. Booking, cancellation, rescheduling --------------------------------------------------------
create or replace function public.consult_book(p_user uuid, p_slot uuid, p_mode text, p_use_credit boolean, p_concern text default null, p_share uuid[] default '{}')
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare st jsonb; sl public.clinician_slots; cl public.clinicians; c public.billing_config; win tstzrange; r public.consultations; s public.subscriptions;
begin
  st := public.billing_state(p_user);
  select * into c from public.billing_config where id = 1;
  select * into sl from public.clinician_slots where id = p_slot for update;
  if not found or sl.status <> 'open' then raise exception 'Slot unavailable'; end if;
  if sl.starts_at < now() + interval '1 hour' then raise exception 'Too soon'; end if;
  if sl.starts_at > now() + interval '15 days' then raise exception 'Too far ahead'; end if;
  select * into cl from public.clinicians where id = sl.clinician_id and active and verification_status in ('demo','verified');
  if not found then raise exception 'Clinician unavailable'; end if;
  if p_mode not in ('video','audio') or not (p_mode = any(cl.modes)) then raise exception 'Invalid mode'; end if;
  if exists (select 1 from public.consultations where user_id = p_user and status = 'booked' and abs(extract(epoch from starts_at - sl.starts_at)) < 1800) then raise exception 'Overlapping booking'; end if;
  if coalesce(array_length(p_share, 1), 0) > 10 or exists (select 1 from unnest(p_share) x where not exists (select 1 from public.reports where id = x and user_id = p_user and status = 'verified')) then raise exception 'Invalid shared report'; end if;
  if p_use_credit then
    if st->>'tier' <> 'care' then raise exception 'Care plan required'; end if;
    select * into s from public.subscriptions where user_id = p_user for update;   -- serialises concurrent redemptions
    if (st->'consultation'->>'remaining')::int < 1 then raise exception 'No credit remaining'; end if;
    if sl.starts_at >= s.expires_at then raise exception 'After plan end'; end if;
    win := public.consult_credit_window(s.activated_at);
    insert into public.consultations(user_id, clinician_id, slot_id, starts_at, mode, payment_type, payment_status, credit_cycle_start, fee_bdt, payout_bdt, concern, shared_report_ids, is_demo)
      values (p_user, cl.id, sl.id, sl.starts_at, p_mode, 'credit', 'not_required', lower(win), 0, cl.payout_bdt, nullif(trim(p_concern), ''), p_share, cl.is_demo) returning * into r;
  else
    if not c.demo_enabled then raise exception 'Payment unavailable'; end if;   -- real gateway: create order, book on IPN
    insert into public.consultations(user_id, clinician_id, slot_id, starts_at, mode, payment_type, payment_status, fee_bdt, payout_bdt, concern, shared_report_ids, is_demo)
      values (p_user, cl.id, sl.id, sl.starts_at, p_mode, 'pay_per_visit', 'demo_paid', c.consult_fee_bdt, cl.payout_bdt, nullif(trim(p_concern), ''), p_share, cl.is_demo) returning * into r;
    insert into public.billing_orders(user_id, billing_cycle, amount_bdt, plan, status, paid_at, payment_method, consultation_id)
      values (p_user, 'monthly', c.consult_fee_bdt, 'consult', 'paid', now(), 'bkash', r.id);
  end if;
  update public.clinician_slots set status = 'booked' where id = sl.id;
  return to_jsonb(r) - 'user_id';
end $$;

create or replace function public.consult_cancel(p_user uuid, p_id uuid) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare r public.consultations; c public.billing_config; early boolean;
begin
  select * into c from public.billing_config where id = 1;
  select * into r from public.consultations where id = p_id and user_id = p_user for update;
  if not found or r.status <> 'booked' then raise exception 'Not cancellable'; end if;
  if r.starts_at <= now() then raise exception 'Already started'; end if;
  early := r.starts_at - now() >= make_interval(hours => c.consult_free_cancel_hours);
  update public.consultations set status = case when early then 'cancelled' else 'cancelled_late' end, cancelled_at = now(),
    payment_status = case when r.payment_type = 'pay_per_visit' and early then 'refund_due' else payment_status end
    where id = r.id returning * into r;
  update public.clinician_slots set status = 'open' where id = r.slot_id and starts_at > now();
  return to_jsonb(r) - 'user_id';
end $$;

create or replace function public.consult_reschedule(p_user uuid, p_id uuid, p_slot uuid) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare r public.consultations; sl public.clinician_slots; c public.billing_config; s public.subscriptions;
begin
  select * into c from public.billing_config where id = 1;
  select * into r from public.consultations where id = p_id and user_id = p_user for update;
  if not found or r.status <> 'booked' then raise exception 'Not reschedulable'; end if;
  if r.starts_at - now() < make_interval(hours => c.consult_free_cancel_hours) then raise exception 'Too late to reschedule'; end if;
  select * into sl from public.clinician_slots where id = p_slot and clinician_id = r.clinician_id for update;
  if not found or sl.status <> 'open' then raise exception 'Slot unavailable'; end if;
  if sl.starts_at < now() + interval '1 hour' or sl.starts_at > now() + interval '15 days' then raise exception 'Invalid time'; end if;
  if r.payment_type = 'credit' then select * into s from public.subscriptions where user_id = p_user; if sl.starts_at >= s.expires_at then raise exception 'After plan end'; end if; end if;
  update public.clinician_slots set status = 'open' where id = r.slot_id;
  update public.clinician_slots set status = 'booked' where id = sl.id;
  update public.consultations set slot_id = sl.id, starts_at = sl.starts_at where id = r.id returning * into r;
  return to_jsonb(r) - 'user_id';
end $$;

-- Demo-only: mark a fictional consultation as completed so the follow-up flow can be shown.
create or replace function public.consult_demo_complete(p_user uuid, p_id uuid) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare r public.consultations;
begin
  if not exists (select 1 from public.billing_config where id = 1 and demo_enabled) then raise exception 'Demo disabled'; end if;
  update public.consultations set status = 'completed',
    visit_summary = 'DEMO SUMMARY — written by a fictional demo clinician, not medical advice. Discussed: cycle history and recent results the patient chose to share. Suggested next step: follow up with a registered doctor in person if symptoms continue.'
    where id = p_id and user_id = p_user and is_demo and status = 'booked' returning * into r;
  if not found then raise exception 'Not a demo booking'; end if;
  return to_jsonb(r) - 'user_id';
end $$;

-- Admin reporting: payouts owed per clinician per month (completed and no-show visits).
create or replace view public.consult_payout_summary with (security_invoker = true) as
  select clinician_id, date_trunc('month', starts_at) as month, count(*) filter (where status = 'completed') as completed,
         count(*) filter (where status = 'no_show') as no_shows, sum(payout_bdt) filter (where status in ('completed','no_show')) as payout_bdt
  from public.consultations where not is_demo group by 1, 2;
revoke all on public.consult_payout_summary from public, anon, authenticated;
grant select on public.consult_payout_summary to service_role;

-- Keep demo availability fresh: 14 days of half-hour slots, 17:00–21:00 Bangladesh time, for demo clinicians.
create or replace function public.consult_seed_demo_slots() returns int language plpgsql security invoker set search_path = '' as $$
declare n int := 0; k int; cl record; d int; h int;
begin
  if not exists (select 1 from public.billing_config where id = 1 and demo_enabled) then return 0; end if;
  for cl in select id from public.clinicians where is_demo and active loop
    for d in 0..14 loop for h in 0..7 loop
      insert into public.clinician_slots(clinician_id, starts_at, ends_at)
        values (cl.id, ((now() at time zone 'Asia/Dhaka')::date + d + time '17:00' + make_interval(mins => h * 30)) at time zone 'Asia/Dhaka',
                       ((now() at time zone 'Asia/Dhaka')::date + d + time '17:20' + make_interval(mins => h * 30)) at time zone 'Asia/Dhaka')
        on conflict do nothing;
      get diagnostics k = row_count; n := n + k;
    end loop; end loop;
  end loop;
  return n;
end $$;

revoke all on function public.consult_credit_window(timestamptz, timestamptz), public.billing_checkout(uuid, text, text), public.billing_simulate(uuid, uuid, text),
  public.consult_book(uuid, uuid, text, boolean, text, uuid[]), public.consult_cancel(uuid, uuid), public.consult_reschedule(uuid, uuid, uuid),
  public.consult_demo_complete(uuid, uuid), public.consult_seed_demo_slots() from public, anon, authenticated;
grant execute on function public.consult_credit_window(timestamptz, timestamptz), public.billing_checkout(uuid, text, text), public.billing_simulate(uuid, uuid, text),
  public.consult_book(uuid, uuid, text, boolean, text, uuid[]), public.consult_cancel(uuid, uuid), public.consult_reschedule(uuid, uuid, uuid),
  public.consult_demo_complete(uuid, uuid), public.consult_seed_demo_slots() to service_role;

-- 5. Fictional demo clinicians (clearly labelled; no real names or registration numbers) ---------
insert into public.clinicians (display_name, specialty, qualifications, registration_body, registration_no, verification_status, is_demo, fee_bdt, payout_bdt, bio)
select * from (values
  ('Demo Doctor A (fictional) — Gynecology', 'gynecology', 'Example: MBBS, FCPS (Obs & Gynae)', 'BMDC', null, 'demo', true, 600, 450, 'Fictional profile for demonstration. Not a real clinician.'),
  ('Demo Doctor B (fictional) — Endocrinology', 'endocrinology', 'Example: MBBS, MD (Endocrinology)', 'BMDC', null, 'demo', true, 600, 450, 'Fictional profile for demonstration. Not a real clinician.'),
  ('Demo Doctor C (fictional) — General medicine', 'general_medicine', 'Example: MBBS', 'BMDC', null, 'demo', true, 400, 300, 'Fictional profile for demonstration. Not a real clinician.'),
  ('Demo Nutritionist D (fictional)', 'nutrition', 'Example: MSc Food & Nutrition', 'BMDC', null, 'demo', true, 400, 250, 'Fictional profile for demonstration. Not a registered professional.')
) v(display_name, specialty, qualifications, registration_body, registration_no, verification_status, is_demo, fee_bdt, payout_bdt, bio)
where not exists (select 1 from public.clinicians where is_demo);
