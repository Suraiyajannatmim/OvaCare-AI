alter table public.profiles add column if not exists meal_budget text not null default 'affordable' check (meal_budget in ('affordable','moderate','flexible')), add column if not exists meal_avoid text[] not null default '{}'::text[] check (cardinality(meal_avoid)<=10 and meal_avoid <@ array['rice','wheat','egg','fish','chicken','dairy','soy','lentils','chickpeas','oats']::text[]), add column if not exists meal_allergy_status text not null default 'unknown' check (meal_allergy_status in ('unknown','none','allergy_or_special_diet'));
grant select (meal_budget,meal_avoid,meal_allergy_status),update (meal_budget,meal_avoid,meal_allergy_status) on public.profiles to authenticated;
revoke select (meal_budget,meal_avoid,meal_allergy_status),update (meal_budget,meal_avoid,meal_allergy_status) on public.profiles from anon;
create table public.personal_meal_plans (
 user_id uuid not null references auth.users(id) on delete cascade,
 log_date date not null,
 meals jsonb not null check (jsonb_typeof(meals)='object' and octet_length(meals::text)<=4000),
 profile_signature text not null check (char_length(profile_signature)<=1000),
 provider text not null check (provider in ('gemini','groq','catalog')),
 updated_at timestamptz not null default now(),
 primary key (user_id,log_date)
);
alter table public.personal_meal_plans enable row level security;
revoke all on public.personal_meal_plans from public,anon,authenticated;
grant select on public.personal_meal_plans to authenticated;
grant select,insert,update,delete on public.personal_meal_plans to service_role;
create policy meal_plan_owner_read on public.personal_meal_plans for select to authenticated using ((select auth.uid())=user_id);;
