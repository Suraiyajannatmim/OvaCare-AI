alter table public.profiles add column if not exists care_food_style text not null default 'unspecified' check (care_food_style in ('unspecified','mixed','vegetarian','vegan','clinical'));
grant select (care_food_style),update (care_food_style) on public.profiles to authenticated;
revoke select (care_food_style),update (care_food_style) on public.profiles from anon;

create table public.care_daily_checks (
 user_id uuid not null references auth.users(id) on delete cascade,
 log_date date not null,
 task_code text not null check (task_code in ('breakfast','lunch','snack','dinner','movement','rest','cycle_log','symptom_log','care_review','thyroid_review','report_review','sleep_routine')),
 completed boolean not null default false,
 updated_at timestamptz not null default now(),
 primary key(user_id,log_date,task_code)
);
create table public.medication_reminders (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 medication_name text not null check (char_length(trim(medication_name)) between 1 and 100),
 prescribed_instructions text not null default '' check (char_length(prescribed_instructions)<=300),
 reminder_time time not null,
 starts_on date not null,
 ends_on date check (ends_on is null or ends_on>=starts_on),
 archived_at timestamptz,
 created_at timestamptz not null default now(),
 unique(id,user_id)
);
create table public.medication_checkins (
 user_id uuid not null references auth.users(id) on delete cascade,
 reminder_id uuid not null,
 log_date date not null,
 status text not null check (status in ('taken','skipped','not_recorded')),
 updated_at timestamptz not null default now(),
 primary key(user_id,reminder_id,log_date),
 foreign key(reminder_id,user_id) references public.medication_reminders(id,user_id) on delete cascade
);
create index medication_reminders_user_idx on public.medication_reminders(user_id,starts_on);
alter table public.care_daily_checks enable row level security;
alter table public.medication_reminders enable row level security;
alter table public.medication_checkins enable row level security;
revoke all on public.care_daily_checks,public.medication_reminders,public.medication_checkins from public,anon,authenticated;
grant select,insert,update on public.care_daily_checks,public.medication_reminders,public.medication_checkins to authenticated;
create policy care_daily_checks_owner on public.care_daily_checks for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy medication_reminders_owner on public.medication_reminders for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy medication_checkins_owner on public.medication_checkins for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);;
