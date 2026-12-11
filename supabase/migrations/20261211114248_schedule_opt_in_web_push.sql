select cron.schedule('ovacare-web-push-minute','* * * * *',$job$
select net.http_post(
 url := 'https://sghdlolcsnujxwchacoh.supabase.co/functions/v1/api/push-dispatch',
 headers := jsonb_build_object('Content-Type','application/json','x-reminder-worker',(select cron_token from public.push_worker_config where id=1)),
 body := '{}'::jsonb, timeout_milliseconds := 55000)
where exists(select 1 from public.push_subscriptions s join public.user_preferences p on p.user_id=s.user_id and p.notify_browser)
$job$);;
