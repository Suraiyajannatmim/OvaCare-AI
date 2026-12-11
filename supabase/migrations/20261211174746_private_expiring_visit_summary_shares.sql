create table public.visit_summary_shares (
 user_id uuid primary key references auth.users(id) on delete cascade,
 token_hash text not null unique check(token_hash ~ '^[0-9a-f]{64}$'),
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=24000),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null check(expires_at>created_at and expires_at<=created_at+interval '25 hours')
);
alter table public.visit_summary_shares enable row level security;
revoke all on public.visit_summary_shares from public,anon,authenticated;
grant select,insert,update,delete on public.visit_summary_shares to service_role;
create index visit_summary_share_expiry on public.visit_summary_shares(expires_at);
select cron.schedule('ovacare-visit-share-expiry','*/15 * * * *',$job$delete from public.visit_summary_shares where expires_at<=now()$job$);;
