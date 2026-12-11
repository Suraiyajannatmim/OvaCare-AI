-- OvaCare AI — core schema
-- All user tables are owner-scoped with Row Level Security.
-- Automatic API exposure is disabled on this project, so every grant below is explicit.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  date_of_birth date check (date_of_birth is null or (date_of_birth > date '1900-01-01' and date_of_birth < current_date)),
  height_cm numeric(5,1) check (height_cm is null or height_cm between 80 and 250),
  weight_kg numeric(5,1) check (weight_kg is null or weight_kg between 20 and 300),
  health_goals text[] not null default '{}' check (cardinality(health_goals) <= 12),
  health_concerns text[] not null default '{}' check (cardinality(health_concerns) <= 12),
  typical_cycle_length int check (typical_cycle_length is null or typical_cycle_length between 15 and 90),
  typical_period_length int check (typical_period_length is null or typical_period_length between 1 and 15),
  onboarding_completed_at timestamptz,
  plan text not null default 'free' check (plan in ('free','premium')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  language text not null default 'en' check (language in ('en','bn','banglish')),
  timezone text not null default 'Asia/Dhaka' check (char_length(timezone) <= 64),
  notify_in_app boolean not null default true,
  notify_browser boolean not null default false,
  notify_email boolean not null default false,
  private_notifications boolean not null default true,
  reduced_motion boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null check (consent_type in (
    'ai_report_processing','ai_guide_reports','ai_guide_cycle','ai_guide_symptoms','ai_guide_wellness','email_reminders'
  )),
  granted boolean not null,
  policy_version text not null default '2026-12',
  created_at timestamptz not null default now()
);
create index consents_user_type_idx on public.consents (user_id, consent_type, created_at desc);

create or replace view public.current_consents with (security_invoker = true) as
  select distinct on (user_id, consent_type) user_id, consent_type, granted, policy_version, created_at
  from public.consents
  order by user_id, consent_type, created_at desc;

create or replace function private.has_consent(p_user uuid, p_type text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select c.granted from public.consents c
    where c.user_id = p_user and c.consent_type = p_type
    order by c.created_at desc limit 1), false);
$$;

create table public.cycle_periods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  start_date date not null,
  end_date date,
  notes text check (char_length(notes) <= 1000),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cycle_end_after_start check (end_date is null or end_date >= start_date),
  constraint cycle_reasonable_length check (end_date is null or end_date - start_date <= 20),
  unique (user_id, start_date)
);
create index cycle_periods_user_idx on public.cycle_periods (user_id, start_date desc);

create table public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  flow text check (flow in ('none','spotting','light','medium','heavy')),
  symptoms text[] not null default '{}' check (cardinality(symptoms) <= 20),
  mood text check (mood in ('low','uneasy','okay','good','great')),
  energy smallint check (energy between 1 and 5),
  sleep_hours numeric(3,1) check (sleep_hours between 0 and 24),
  water_glasses smallint check (water_glasses between 0 and 40),
  activity_minutes smallint check (activity_minutes between 0 and 1440),
  weight_kg numeric(5,1) check (weight_kg between 20 and 300),
  notes text check (char_length(notes) <= 2000),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);
create index daily_logs_user_idx on public.daily_logs (user_id, log_date desc);

create table public.wellness_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('water_glasses','sleep_hours','activity_minutes','custom')),
  label text check (char_length(label) <= 80),
  target numeric check (target > 0 and target < 2000),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index wellness_goals_user_idx on public.wellness_goals (user_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Medical report' check (char_length(title) between 1 and 120),
  category text not null default 'other' check (category in (
    'cbc','thyroid','hormonal','vitamin_d','vitamin_b12','hba1c','glucose','lipid',
    'iron','urine','ultrasound','other')),
  lab_name text check (char_length(lab_name) <= 160),
  collection_date date,
  report_date date,
  status text not null default 'uploaded' check (status in (
    'uploaded','extracting','needs_review','verified','rejected','failed')),
  current_version_id uuid,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reports_user_idx on public.reports (user_id, collection_date desc nulls last, created_at desc);

create table public.report_versions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  version_no int not null default 1 check (version_no >= 1),
  storage_path text not null check (char_length(storage_path) <= 300),
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png','image/webp')),
  file_size int not null check (file_size > 0 and file_size <= 15728640),
  page_count int check (page_count between 1 and 20),
  sha256 text check (sha256 ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  unique (report_id, version_no)
);
create index report_versions_report_idx on public.report_versions (report_id, version_no desc);
create index report_versions_user_idx on public.report_versions (user_id);

alter table public.reports
  add constraint reports_current_version_fk foreign key (current_version_id)
  references public.report_versions(id) on delete set null;
create index reports_current_version_idx on public.reports (current_version_id);

create table public.extraction_runs (
  id uuid primary key default gen_random_uuid(),
  report_version_id uuid not null references public.report_versions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  method text not null check (method in ('gemini','groq_vision','groq_text','gemini_text','local_text','local_ocr','manual')),
  model text check (char_length(model) <= 120),
  status text not null check (status in ('running','succeeded','failed')),
  error_code text check (char_length(error_code) <= 80),
  value_count int,
  duration_ms int,
  attempts jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index extraction_runs_version_idx on public.extraction_runs (report_version_id, created_at desc);
create index extraction_runs_user_idx on public.extraction_runs (user_id);

create table public.extracted_values (
  id uuid primary key default gen_random_uuid(),
  report_version_id uuid not null references public.report_versions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  extraction_run_id uuid references public.extraction_runs(id) on delete set null,
  kind text not null default 'lab' check (kind in ('lab','finding')),
  test_name text not null check (char_length(test_name) between 1 and 160),
  test_code text check (test_code ~ '^[a-z0-9_]{1,60}$'),
  value_text text check (char_length(value_text) <= 2000),
  value_numeric numeric,
  unit text check (char_length(unit) <= 40),
  ref_low numeric,
  ref_high numeric,
  ref_text text check (char_length(ref_text) <= 200),
  flag_printed text check (char_length(flag_printed) <= 20),
  source_page int check (source_page between 1 and 20),
  source_text text check (char_length(source_text) <= 500),
  confidence numeric(3,2) check (confidence between 0 and 1),
  uncertain boolean not null default false,
  evidence_found boolean,
  user_status text not null default 'pending' check (user_status in ('pending','confirmed','corrected','added','rejected')),
  original jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ev_ref_order check (ref_low is null or ref_high is null or ref_low <= ref_high)
);
create index extracted_values_version_idx on public.extracted_values (report_version_id, sort_order);
create index extracted_values_user_idx on public.extracted_values (user_id);
create index extracted_values_run_idx on public.extracted_values (extraction_run_id);

create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  report_version_id uuid not null references public.report_versions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  values_hash text not null,
  value_count int not null,
  verified_at timestamptz not null default now(),
  invalidated_at timestamptz,
  invalidated_reason text
);
create unique index verifications_one_active_idx on public.verifications (report_version_id) where invalidated_at is null;
create index verifications_version_idx on public.verifications (report_version_id);
create index verifications_user_idx on public.verifications (user_id);

create table public.observations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  report_id uuid not null references public.reports(id) on delete cascade,
  report_version_id uuid not null references public.report_versions(id) on delete cascade,
  verification_id uuid not null references public.verifications(id) on delete cascade,
  extracted_value_id uuid references public.extracted_values(id) on delete set null,
  kind text not null,
  test_code text,
  test_name text not null,
  value_numeric numeric,
  value_text text,
  unit text,
  ref_low numeric,
  ref_high numeric,
  ref_text text,
  range_status text not null check (range_status in ('below','within','above','unknown','not_applicable')),
  collection_date date,
  created_at timestamptz not null default now()
);
create index observations_user_code_idx on public.observations (user_id, test_code, collection_date);
create index observations_version_idx on public.observations (report_version_id);
create index observations_verification_idx on public.observations (verification_id);
create index observations_report_idx on public.observations (report_id);
create index observations_ev_idx on public.observations (extracted_value_id);

create table public.interpretations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  report_version_id uuid not null references public.report_versions(id) on delete cascade,
  verification_id uuid not null references public.verifications(id) on delete cascade,
  language text not null check (language in ('en','bn','banglish')),
  content jsonb not null,
  generator text not null check (char_length(generator) <= 120),
  created_at timestamptz not null default now(),
  unique (verification_id, language)
);
create index interpretations_user_idx on public.interpretations (user_id);
create index interpretations_version_idx on public.interpretations (report_version_id);

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New conversation' check (char_length(title) <= 120),
  language text not null default 'en' check (language in ('en','bn','banglish')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ai_conversations_user_idx on public.ai_conversations (user_id, updated_at desc);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) <= 8000),
  context_used text[] not null default '{}',
  safety_flag text check (safety_flag in ('urgent','none')),
  generator text,
  created_at timestamptz not null default now()
);
create index ai_messages_conv_idx on public.ai_messages (conversation_id, created_at);
create index ai_messages_user_idx on public.ai_messages (user_id);

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('pcos_education','general_wellbeing')),
  answers jsonb not null,
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint answers_size check (pg_column_size(answers) < 20000)
);
create index assessments_user_idx on public.assessments (user_id, created_at desc);

create table public.care_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('lab_test','appointment','checkup','reminder')),
  title text not null check (char_length(title) between 1 and 140),
  notes text check (char_length(notes) <= 2000),
  provider_name text check (char_length(provider_name) <= 140),
  location text check (char_length(location) <= 200),
  due_at timestamptz not null,
  remind_before_minutes int not null default 1440 check (remind_before_minutes between 0 and 20160),
  status text not null default 'planned' check (status in ('planned','done','cancelled')),
  completed_at timestamptz,
  related_report_id uuid references public.reports(id) on delete set null,
  source text not null default 'user' check (source in ('user','clinician_instruction')),
  version int not null default 1,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index care_tasks_user_due_idx on public.care_tasks (user_id, due_at);
create index care_tasks_report_idx on public.care_tasks (related_report_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  care_task_id uuid references public.care_tasks(id) on delete cascade,
  channel text not null check (channel in ('in_app','web_push')),
  title text not null check (char_length(title) <= 140),
  body text check (char_length(body) <= 400),
  scheduled_for timestamptz not null,
  status text not null default 'pending' check (status in ('pending','sent','failed','cancelled')),
  sent_at timestamptz,
  read_at timestamptz,
  error text check (char_length(error) <= 300),
  dedupe_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index notifications_due_idx on public.notifications (status, scheduled_for);
create index notifications_user_idx on public.notifications (user_id, scheduled_for desc);
create index notifications_task_idx on public.notifications (care_task_id);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  user_agent text check (char_length(user_agent) <= 300),
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

create table public.audit_events (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade,
  event_type text not null check (char_length(event_type) <= 60),
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_events_user_idx on public.audit_events (user_id, created_at desc);

create table private.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_day date not null default (now() at time zone 'utc')::date,
  kind text not null,
  count int not null default 0,
  primary key (user_id, usage_day, kind)
);

create table private.provider_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['profiles','user_preferences','cycle_periods','daily_logs','wellness_goals',
                           'reports','extracted_values','ai_conversations','care_tasks']
  loop
    execute format('create trigger %I before update on public.%I for each row execute function private.touch_updated_at()', t || '_touch', t);
  end loop;
end $$;

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_lang text := coalesce(new.raw_user_meta_data->>'language', 'en');
begin
  if v_lang not in ('en','bn','banglish') then v_lang := 'en'; end if;
  insert into public.profiles (id, display_name)
    values (new.id, left(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), 80))
    on conflict (id) do nothing;
  insert into public.user_preferences (user_id, language) values (new.id, v_lang)
    on conflict (user_id) do nothing;
  insert into public.audit_events (user_id, event_type) values (new.id, 'account_created');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();
;
