create extension if not exists pg_cron;
alter table public.user_preferences add column if not exists notify_daily_tasks boolean not null default false;
grant select(notify_daily_tasks),update(notify_daily_tasks) on public.user_preferences to authenticated;
revoke insert,update on public.push_subscriptions from authenticated,anon;
create table if not exists public.push_worker_config (
 id int primary key check(id=1), cron_token text not null default (gen_random_uuid()::text||gen_random_uuid()::text), public_key text, private_key text
);
alter table public.push_worker_config enable row level security;
revoke all on public.push_worker_config from public,anon,authenticated;
grant select,insert,update on public.push_worker_config to service_role;
insert into public.push_worker_config(id) values(1) on conflict do nothing;
alter table public.notifications add column if not exists claimed_at timestamptz;
create or replace function public.claim_due_push_reminders() returns setof public.notifications
language plpgsql security invoker set search_path='' as $$
declare d date := (now() at time zone 'Asia/Dhaka')::date;
begin
 update public.notifications set status='failed',error='Delivery window expired' where channel='web_push' and status='pending' and scheduled_for<now()-interval '15 minutes';
 insert into public.notifications(user_id,channel,title,body,scheduled_for,dedupe_key)
 select distinct m.user_id,'web_push','OvaCare reminder','You have a scheduled health reminder. Open OvaCare to view it.',(d+m.reminder_time) at time zone 'Asia/Dhaka','med:'||d::text||':'||m.reminder_time::text
 from public.medication_reminders m join public.user_preferences p on p.user_id=m.user_id and p.notify_browser
 where m.archived_at is null and m.starts_on<=d and (m.ends_on is null or m.ends_on>=d)
 and (d+m.reminder_time) at time zone 'Asia/Dhaka' between now()-interval '5 minutes' and now()
 and exists(select 1 from public.push_subscriptions s where s.user_id=m.user_id)
 and not exists(select 1 from public.medication_checkins c where c.user_id=m.user_id and c.reminder_id=m.id and c.log_date=d and c.status in ('taken','skipped'))
 on conflict(user_id,dedupe_key) do nothing;
 insert into public.notifications(user_id,care_task_id,channel,title,body,scheduled_for,dedupe_key)
 select t.user_id,t.id,'web_push','OvaCare reminder','You have a scheduled health reminder. Open OvaCare to view it.',t.due_at-make_interval(mins=>t.remind_before_minutes),'care:'||t.id::text||':'||extract(epoch from t.due_at)::text||':'||t.remind_before_minutes::text
 from public.care_tasks t join public.user_preferences p on p.user_id=t.user_id and p.notify_browser
 where t.status='planned' and not t.is_demo and t.due_at>=now() and t.due_at-make_interval(mins=>t.remind_before_minutes) between now()-interval '5 minutes' and now()
 and exists(select 1 from public.push_subscriptions s where s.user_id=t.user_id)
 on conflict(user_id,dedupe_key) do nothing;
 insert into public.notifications(user_id,channel,title,body,scheduled_for,dedupe_key)
 select p.user_id,'web_push','OvaCare daily check-in','Your daily wellness check-in is available in OvaCare.',(d+time '20:00') at time zone 'Asia/Dhaka','daily:'||d::text
 from public.user_preferences p where p.notify_browser and p.notify_daily_tasks
 and (d+time '20:00') at time zone 'Asia/Dhaka' between now()-interval '5 minutes' and now()
 and exists(select 1 from public.push_subscriptions s where s.user_id=p.user_id)
 on conflict(user_id,dedupe_key) do nothing;
 return query with picked as (select n.id from public.notifications n join public.user_preferences p on p.user_id=n.user_id and p.notify_browser where n.channel='web_push' and n.status='pending' and n.claimed_at is null and n.scheduled_for<=now() and n.scheduled_for>=now()-interval '5 minutes' order by n.scheduled_for limit 15 for update of n skip locked) update public.notifications n set claimed_at=now() from picked where n.id=picked.id returning n.*;
end $$;
revoke all on function public.claim_due_push_reminders() from public,anon,authenticated;
grant execute on function public.claim_due_push_reminders() to service_role;
;
