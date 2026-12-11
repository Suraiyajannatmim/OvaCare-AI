do $$
declare t text;
begin
  foreach t in array array['profiles','user_preferences','consents','cycle_periods','daily_logs','wellness_goals',
    'reports','report_versions','extraction_runs','extracted_values','verifications','observations','interpretations',
    'ai_conversations','ai_messages','assessments','care_tasks','notifications','push_subscriptions','audit_events']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

create policy profiles_select on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
grant select on public.profiles to authenticated;
grant update (display_name, date_of_birth, height_cm, weight_kg, health_goals, health_concerns,
              typical_cycle_length, typical_period_length, onboarding_completed_at) on public.profiles to authenticated;

create policy prefs_select on public.user_preferences for select to authenticated using (user_id = (select auth.uid()));
create policy prefs_update on public.user_preferences for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select on public.user_preferences to authenticated;
grant update (language, timezone, notify_in_app, notify_browser, notify_email, private_notifications, reduced_motion)
  on public.user_preferences to authenticated;

create policy consents_select on public.consents for select to authenticated using (user_id = (select auth.uid()));
create policy consents_insert on public.consents for insert to authenticated with check (user_id = (select auth.uid()));
grant select on public.consents to authenticated;
grant insert (user_id, consent_type, granted) on public.consents to authenticated;
grant select on public.current_consents to authenticated;

do $$
declare t text;
begin
  foreach t in array array['cycle_periods','daily_logs','wellness_goals','care_tasks']
  loop
    execute format('create policy %1$s_select on public.%1$I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy %1$s_insert on public.%1$I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy %1$s_update on public.%1$I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy %1$s_delete on public.%1$I for delete to authenticated using (user_id = (select auth.uid()))', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
revoke update on public.care_tasks from authenticated;
grant update (kind, title, notes, provider_name, location, due_at, remind_before_minutes, status, completed_at,
              related_report_id, source) on public.care_tasks to authenticated;

create policy reports_select on public.reports for select to authenticated using (user_id = (select auth.uid()));
create policy reports_insert on public.reports for insert to authenticated with check (user_id = (select auth.uid()));
create policy reports_update on public.reports for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy reports_delete on public.reports for delete to authenticated using (user_id = (select auth.uid()));
grant select, delete on public.reports to authenticated;
grant insert (user_id, title, category, lab_name, collection_date, report_date, is_demo) on public.reports to authenticated;
grant update (title, category, lab_name, collection_date, report_date) on public.reports to authenticated;

create policy report_versions_select on public.report_versions for select to authenticated using (user_id = (select auth.uid()));
grant select on public.report_versions to authenticated;

create policy extraction_runs_select on public.extraction_runs for select to authenticated using (user_id = (select auth.uid()));
create policy extraction_runs_insert on public.extraction_runs for insert to authenticated
  with check (user_id = (select auth.uid())
    and method in ('local_text','local_ocr','manual')
    and exists (select 1 from public.report_versions v where v.id = report_version_id and v.user_id = (select auth.uid())));
grant select on public.extraction_runs to authenticated;
grant insert (report_version_id, user_id, method, model, status, error_code, value_count, duration_ms) on public.extraction_runs to authenticated;

create policy ev_select on public.extracted_values for select to authenticated using (user_id = (select auth.uid()));
create policy ev_insert on public.extracted_values for insert to authenticated
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.report_versions v where v.id = report_version_id and v.user_id = (select auth.uid()))
    and (extraction_run_id is null or exists (select 1 from public.extraction_runs r where r.id = extraction_run_id and r.user_id = (select auth.uid()))));
create policy ev_update on public.extracted_values for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy ev_delete on public.extracted_values for delete to authenticated using (user_id = (select auth.uid()));
grant select, delete on public.extracted_values to authenticated;
grant insert (report_version_id, user_id, extraction_run_id, kind, test_name, test_code, value_text, value_numeric, unit,
              ref_low, ref_high, ref_text, flag_printed, source_page, source_text, confidence, uncertain, user_status,
              original, sort_order) on public.extracted_values to authenticated;
grant update (kind, test_name, test_code, value_text, value_numeric, unit, ref_low, ref_high, ref_text, user_status, sort_order)
  on public.extracted_values to authenticated;

create policy verifications_select on public.verifications for select to authenticated using (user_id = (select auth.uid()));
create policy observations_select on public.observations for select to authenticated using (user_id = (select auth.uid()));
create policy interpretations_select on public.interpretations for select to authenticated using (user_id = (select auth.uid()));
grant select on public.verifications, public.observations, public.interpretations to authenticated;

create policy conv_select on public.ai_conversations for select to authenticated using (user_id = (select auth.uid()));
create policy conv_insert on public.ai_conversations for insert to authenticated with check (user_id = (select auth.uid()));
create policy conv_update on public.ai_conversations for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy conv_delete on public.ai_conversations for delete to authenticated using (user_id = (select auth.uid()));
grant select, delete on public.ai_conversations to authenticated;
grant insert (user_id, title, language) on public.ai_conversations to authenticated;
grant update (title, language) on public.ai_conversations to authenticated;
create policy msg_select on public.ai_messages for select to authenticated using (user_id = (select auth.uid()));
grant select on public.ai_messages to authenticated;

create policy assess_select on public.assessments for select to authenticated using (user_id = (select auth.uid()));
create policy assess_insert on public.assessments for insert to authenticated with check (user_id = (select auth.uid()));
create policy assess_delete on public.assessments for delete to authenticated using (user_id = (select auth.uid()));
grant select, delete on public.assessments to authenticated;
grant insert (user_id, kind, answers, summary) on public.assessments to authenticated;

create policy notif_select on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy notif_update on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy push_select on public.push_subscriptions for select to authenticated using (user_id = (select auth.uid()));
create policy push_insert on public.push_subscriptions for insert to authenticated with check (user_id = (select auth.uid()));
create policy push_delete on public.push_subscriptions for delete to authenticated using (user_id = (select auth.uid()));
grant select, delete on public.push_subscriptions to authenticated;
grant insert (user_id, endpoint, p256dh, auth, user_agent) on public.push_subscriptions to authenticated;

create policy audit_select on public.audit_events for select to authenticated using (user_id = (select auth.uid()));
grant select on public.audit_events to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reports', 'reports', false, 15728640, array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy reports_obj_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'reports' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy reports_obj_select on storage.objects for select to authenticated
  using (bucket_id = 'reports' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy reports_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'reports' and (storage.foldername(name))[1] = (select auth.uid())::text);

create or replace function private.audit(p_user uuid, p_type text, p_detail jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_events (user_id, event_type, detail) values (p_user, p_type, coalesce(p_detail, '{}'::jsonb));
$$;

create or replace function private.parse_decimal(p text)
returns numeric language sql immutable set search_path = '' as $$
  select case when p ~ '^\s*[-+]?([0-9]+(\.[0-9]+)?|\.[0-9]+)\s*$' then trim(p)::numeric else null end;
$$;

create or replace function public.create_report_version(
  p_report_id uuid, p_storage_path text, p_mime text, p_size int, p_pages int default null, p_sha256 text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_report public.reports%rowtype;
  v_next int;
  v_id uuid;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select * into v_report from public.reports where id = p_report_id and user_id = v_uid for update;
  if not found then raise exception 'report_not_found' using errcode = 'P0002'; end if;
  if p_storage_path is null or p_storage_path not like v_uid::text || '/' || p_report_id::text || '/%' then
    raise exception 'invalid_storage_path' using errcode = '22023';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'reports' and o.name = p_storage_path) then
    raise exception 'file_not_uploaded' using errcode = 'P0002';
  end if;

  select coalesce(max(version_no), 0) + 1 into v_next from public.report_versions where report_id = p_report_id;
  insert into public.report_versions (report_id, user_id, version_no, storage_path, mime_type, file_size, page_count, sha256)
    values (p_report_id, v_uid, v_next, p_storage_path, p_mime, p_size, p_pages, lower(p_sha256))
    returning id into v_id;

  update public.verifications set invalidated_at = now(), invalidated_reason = 'original_replaced'
    where invalidated_at is null
      and report_version_id in (select id from public.report_versions where report_id = p_report_id and id <> v_id);
  delete from public.observations where report_id = p_report_id;

  update public.reports set current_version_id = v_id, status = 'uploaded' where id = p_report_id;
  perform private.audit(v_uid, case when v_next = 1 then 'report_uploaded' else 'report_replaced' end,
    jsonb_build_object('report_id', p_report_id, 'version', v_next));
  return v_id;
end $$;

create or replace function private.values_hash(p_version uuid)
returns text language sql stable security definer set search_path = '' as $$
  select md5(coalesce(string_agg(concat_ws('|', e.id, e.kind, e.test_name, e.test_code, e.value_text, e.unit,
           e.ref_low, e.ref_high, e.ref_text, e.user_status), E'\n' order by e.id), ''))
  from public.extracted_values e where e.report_version_id = p_version;
$$;

create or replace function public.verify_report_version(p_version_id uuid, p_expected_hash text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_version public.report_versions%rowtype;
  v_report public.reports%rowtype;
  v_pending int; v_incomplete int; v_kept int;
  v_hash text; v_ver uuid;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select * into v_version from public.report_versions where id = p_version_id and user_id = v_uid for update;
  if not found then raise exception 'version_not_found' using errcode = 'P0002'; end if;
  select * into v_report from public.reports where id = v_version.report_id for update;
  if v_report.current_version_id is distinct from p_version_id then
    raise exception 'not_current_version' using errcode = '22023';
  end if;

  select count(*) filter (where user_status = 'pending'),
         count(*) filter (where user_status <> 'rejected' and (nullif(trim(value_text), '') is null)),
         count(*) filter (where user_status <> 'rejected')
    into v_pending, v_incomplete, v_kept
    from public.extracted_values where report_version_id = p_version_id;

  if v_pending > 0 then raise exception 'values_pending_review:%', v_pending using errcode = '22023'; end if;
  if v_incomplete > 0 then raise exception 'values_missing_result:%', v_incomplete using errcode = '22023'; end if;
  if v_kept = 0 then raise exception 'nothing_to_verify' using errcode = '22023'; end if;

  v_hash := private.values_hash(p_version_id);
  if p_expected_hash is not null and p_expected_hash <> v_hash then
    raise exception 'values_changed_since_review' using errcode = '40001';
  end if;

  update public.verifications set invalidated_at = now(), invalidated_reason = 'reverified'
    where report_version_id = p_version_id and invalidated_at is null;
  delete from public.observations where report_version_id = p_version_id;

  insert into public.verifications (report_version_id, user_id, values_hash, value_count)
    values (p_version_id, v_uid, v_hash, v_kept) returning id into v_ver;

  insert into public.observations (user_id, report_id, report_version_id, verification_id, extracted_value_id, kind,
      test_code, test_name, value_numeric, value_text, unit, ref_low, ref_high, ref_text, range_status, collection_date)
  select v_uid, v_report.id, p_version_id, v_ver, e.id, e.kind, e.test_code, e.test_name,
         n.num, e.value_text, e.unit, e.ref_low, e.ref_high, e.ref_text,
         case
           when e.kind = 'finding' then 'not_applicable'
           when n.num is null or (e.ref_low is null and e.ref_high is null) then 'unknown'
           when e.ref_low is not null and n.num < e.ref_low then 'below'
           when e.ref_high is not null and n.num > e.ref_high then 'above'
           else 'within'
         end,
         coalesce(v_report.collection_date, v_report.report_date)
  from public.extracted_values e
  cross join lateral (select private.parse_decimal(e.value_text) as num) n
  where e.report_version_id = p_version_id and e.user_status <> 'rejected';

  update public.reports set status = 'verified' where id = v_report.id;
  perform private.audit(v_uid, 'report_verified', jsonb_build_object('report_id', v_report.id, 'version_id', p_version_id, 'values', v_kept));
  return v_ver;
end $$;

create or replace function private.invalidate_on_value_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_version uuid := coalesce(new.report_version_id, old.report_version_id);
  v_report uuid;
  n int;
begin
  update public.verifications set invalidated_at = now(), invalidated_reason = 'values_modified'
    where report_version_id = v_version and invalidated_at is null;
  get diagnostics n = row_count;
  if n > 0 then
    delete from public.observations where report_version_id = v_version;
    select report_id into v_report from public.report_versions where id = v_version;
    update public.reports set status = 'needs_review' where id = v_report and current_version_id = v_version;
    perform private.audit(coalesce(new.user_id, old.user_id), 'verification_invalidated',
      jsonb_build_object('version_id', v_version));
  end if;
  return null;
end $$;

create trigger extracted_values_invalidate_ins after insert on public.extracted_values
  for each row execute function private.invalidate_on_value_change();
create trigger extracted_values_invalidate_upd after update on public.extracted_values
  for each row when (old.* is distinct from new.*) execute function private.invalidate_on_value_change();
create trigger extracted_values_invalidate_del after delete on public.extracted_values
  for each row execute function private.invalidate_on_value_change();

create or replace function public.reject_extraction(p_version_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_report uuid;
begin
  select report_id into v_report from public.report_versions where id = p_version_id and user_id = v_uid;
  if not found then raise exception 'version_not_found' using errcode = 'P0002'; end if;
  delete from public.extracted_values where report_version_id = p_version_id and user_status <> 'added';
  update public.reports set status = 'rejected' where id = v_report and current_version_id = p_version_id;
  perform private.audit(v_uid, 'extraction_rejected', jsonb_build_object('version_id', p_version_id));
end $$;

create or replace function public.mark_report_needs_review(p_version_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  update public.reports r set status = 'needs_review'
   from public.report_versions v
   where v.id = p_version_id and v.user_id = v_uid and r.id = v.report_id
     and r.current_version_id = v.id and r.status <> 'verified';
end $$;

create or replace function private.care_task_version()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  if new.status = 'done' and old.status <> 'done' and new.completed_at is null then new.completed_at := now(); end if;
  if new.status <> 'done' then new.completed_at := null; end if;
  return new;
end $$;
create trigger care_tasks_version before update on public.care_tasks
  for each row execute function private.care_task_version();

create or replace function private.schedule_care_notifications()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_private boolean;
  v_at timestamptz;
  v_title text; v_body text;
  ch text;
begin
  if tg_op = 'UPDATE' then
    update public.notifications set status = 'cancelled'
      where care_task_id = new.id and status = 'pending';
  end if;
  if new.status <> 'planned' then return new; end if;
  v_at := new.due_at - make_interval(mins => new.remind_before_minutes);
  if v_at < now() - interval '5 minutes' then v_at := now(); end if;
  if new.due_at < now() then return new; end if;

  select coalesce(p.private_notifications, true) into v_private from public.user_preferences p where p.user_id = new.user_id;
  v_private := coalesce(v_private, true);
  v_title := case when v_private then 'OvaCare reminder' else left(new.title, 140) end;
  v_body := case when v_private then 'You have an upcoming item in your care plan.'
                 else 'Due ' || to_char(new.due_at at time zone 'Asia/Dhaka', 'DD Mon, HH24:MI') end;

  foreach ch in array array['in_app','web_push'] loop
    insert into public.notifications (user_id, care_task_id, channel, title, body, scheduled_for, dedupe_key)
    values (new.user_id, new.id, ch, v_title, v_body, v_at, new.id::text || ':' || new.version || ':' || ch)
    on conflict (user_id, dedupe_key) do nothing;
  end loop;
  return new;
end $$;
create trigger care_tasks_schedule after insert or update of due_at, remind_before_minutes, status, title on public.care_tasks
  for each row execute function private.schedule_care_notifications();

create or replace function public.claim_due_push_notifications(p_limit int default 50)
returns setof public.notifications language sql security definer set search_path = '' as $$
  update public.notifications n set status = 'sent', sent_at = now()
  where n.id in (
    select id from public.notifications
    where channel = 'web_push' and status = 'pending' and scheduled_for <= now()
    order by scheduled_for limit p_limit for update skip locked)
  returning n.*;
$$;

create or replace function public.consume_ai_quota(p_user uuid, p_kind text, p_limit int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_count int;
begin
  insert into private.ai_usage (user_id, kind, count) values (p_user, p_kind, 1)
  on conflict (user_id, usage_day, kind) do update set count = private.ai_usage.count + 1
  returning count into v_count;
  return v_count <= p_limit;
end $$;

create or replace function public.has_consent(p_user uuid, p_type text)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_consent(p_user, p_type);
$$;

create or replace function public.provider_state_get(p_key text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select value from private.provider_state where key = p_key and updated_at > now() - interval '6 hours';
$$;
create or replace function public.provider_state_set(p_key text, p_value jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into private.provider_state (key, value) values (p_key, p_value)
  on conflict (key) do update set value = excluded.value, updated_at = now();
$$;

create or replace function public.audit_event(p_user uuid, p_type text, p_detail jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = '' as $$
  select private.audit(p_user, p_type, p_detail);
$$;

create or replace function public.export_my_data()
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  return jsonb_build_object(
    'exported_at', now(),
    'format', 'ovacare-export-v1',
    'profile', (select to_jsonb(p) from public.profiles p where id = v_uid),
    'preferences', (select to_jsonb(p) from public.user_preferences p where user_id = v_uid),
    'consents', coalesce((select jsonb_agg(c order by created_at) from public.consents c where user_id = v_uid), '[]'),
    'cycle_periods', coalesce((select jsonb_agg(c order by start_date) from public.cycle_periods c where user_id = v_uid), '[]'),
    'daily_logs', coalesce((select jsonb_agg(d order by log_date) from public.daily_logs d where user_id = v_uid), '[]'),
    'wellness_goals', coalesce((select jsonb_agg(w) from public.wellness_goals w where user_id = v_uid), '[]'),
    'reports', coalesce((select jsonb_agg(r order by created_at) from public.reports r where user_id = v_uid), '[]'),
    'report_versions', coalesce((select jsonb_agg(v order by created_at) from public.report_versions v where user_id = v_uid), '[]'),
    'extracted_values', coalesce((select jsonb_agg(e order by created_at) from public.extracted_values e where user_id = v_uid), '[]'),
    'verifications', coalesce((select jsonb_agg(v order by verified_at) from public.verifications v where user_id = v_uid), '[]'),
    'observations', coalesce((select jsonb_agg(o order by collection_date) from public.observations o where user_id = v_uid), '[]'),
    'interpretations', coalesce((select jsonb_agg(i order by created_at) from public.interpretations i where user_id = v_uid), '[]'),
    'ai_conversations', coalesce((select jsonb_agg(c order by created_at) from public.ai_conversations c where user_id = v_uid), '[]'),
    'ai_messages', coalesce((select jsonb_agg(m order by created_at) from public.ai_messages m where user_id = v_uid), '[]'),
    'assessments', coalesce((select jsonb_agg(a order by created_at) from public.assessments a where user_id = v_uid), '[]'),
    'care_tasks', coalesce((select jsonb_agg(t order by due_at) from public.care_tasks t where user_id = v_uid), '[]'),
    'notifications', coalesce((select jsonb_agg(n order by scheduled_for) from public.notifications n where user_id = v_uid), '[]'),
    'audit_events', coalesce((select jsonb_agg(a order by created_at) from public.audit_events a where user_id = v_uid), '[]')
  );
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant usage on schema private to service_role;
grant execute on function public.create_report_version(uuid, text, text, int, int, text) to authenticated;
grant execute on function public.verify_report_version(uuid, text) to authenticated;
grant execute on function public.reject_extraction(uuid) to authenticated;
grant execute on function public.mark_report_needs_review(uuid) to authenticated;
grant execute on function public.export_my_data() to authenticated;
grant execute on function public.consume_ai_quota(uuid, text, int) to service_role;
grant execute on function public.has_consent(uuid, text) to service_role;
grant execute on function public.provider_state_get(text) to service_role;
grant execute on function public.provider_state_set(text, jsonb) to service_role;
grant execute on function public.audit_event(uuid, text, jsonb) to service_role;
grant execute on function public.claim_due_push_notifications(int) to service_role;

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
;
