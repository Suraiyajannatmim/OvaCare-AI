-- Live cross-user isolation test. Run in the Supabase SQL editor (as postgres). Read-only in effect:
-- every write attempt is expected to be blocked, and the whole script runs in one transaction that
-- is rolled back. Uses the two synthetic QA accounts (qa.*@example.com, one Free, one Plus).
-- Expected: every "A ..." row reports 0 rows or "blocked"; control rows show B owns data.
begin;
create temp table _sec(test text, result text) on commit drop;
do $$
declare a uuid; b uuid; bv uuid; n int; res text[] := '{}';
begin
 select u.id into a from auth.users u join public.subscriptions s on s.user_id=u.id where u.email like 'qa.%@example.com' and s.plan='free' limit 1;
 select u.id into b from auth.users u join public.subscriptions s on s.user_id=u.id where u.email like 'qa.%@example.com' and s.plan='plus' limit 1;
 select current_version_id into bv from public.reports where user_id=b and current_version_id is not null limit 1;
 select count(*) into n from public.reports where user_id=b; res := res || ('control: B owns reports (as admin)|'||n);
 perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
 set local role authenticated;
 select count(*) into n from public.reports where user_id=b; res := res || ('A reads B reports|'||n||' rows');
 select count(*) into n from public.observations where user_id=b; res := res || ('A reads B verified lab values|'||n||' rows');
 select count(*) into n from public.ai_messages where user_id=b; res := res || ('A reads B AI messages|'||n||' rows');
 select count(*) into n from public.daily_logs where user_id=b; res := res || ('A reads B daily logs|'||n||' rows');
 select count(*) into n from storage.objects where bucket_id='reports' and owner_id=b::text; res := res || ('A lists B report files|'||n||' rows');
 begin update public.daily_logs set notes='x' where user_id=b; get diagnostics n = row_count; res := res || ('A edits B daily logs|'||n||' rows');
 exception when others then res := res || ('A edits B daily logs|blocked '||sqlstate); end;
 begin update public.subscriptions set plan='plus' where user_id=a; get diagnostics n=row_count; res := res || ('A self-upgrades to Plus|'||n||' rows');
 exception when others then res := res || ('A self-upgrades to Plus|blocked '||sqlstate); end;
 begin insert into public.observations(user_id,report_id,report_version_id,verification_id,kind,test_name,range_status) select a, report_id, id, gen_random_uuid(),'lab','forged','within' from public.report_versions limit 1; res := res || 'A forges a verified lab value|INSERTED';
 exception when others then res := res || ('A forges a verified lab value|blocked '||sqlstate); end;
 begin perform public.verify_report_version(bv, 'x'); res := res || 'A verifies B report|ALLOWED';
 exception when others then res := res || ('A verifies B report|blocked: '||left(sqlerrm,50)); end;
 begin select count(*) into n from public.visit_summary_shares; res := res || ('A reads share-token table|'||n||' rows');
 exception when others then res := res || ('A reads share-token table|blocked '||sqlstate); end;
 begin select count(*) into n from public.billing_config; res := res || ('A reads billing config|'||n||' rows');
 exception when others then res := res || ('A reads billing config|blocked '||sqlstate); end;
 begin select count(*) into n from private.ai_usage; res := res || ('A reads private AI usage|'||n||' rows');
 exception when others then res := res || ('A reads private AI usage|blocked '||sqlstate); end;
 reset role;
 perform set_config('request.jwt.claims', '{"role":"anon"}', true);
 set local role anon;
 begin select count(*) into n from public.profiles; res := res || ('anon reads profiles|'||n||' rows');
 exception when others then res := res || ('anon reads profiles|blocked '||sqlstate); end;
 begin select count(*) into n from public.observations; res := res || ('anon reads lab values|'||n||' rows');
 exception when others then res := res || ('anon reads lab values|blocked '||sqlstate); end;
 reset role;
 insert into _sec select split_part(x,'|',1), split_part(x,'|',2) from unnest(res) x;
end $$;
select * from _sec;
rollback;
