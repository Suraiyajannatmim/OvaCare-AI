
create table public.billing_config (
 id integer primary key check(id=1),
 monthly_bdt integer not null default 199 check(monthly_bdt>0),
 yearly_bdt integer not null default 1999 check(yearly_bdt>0),
 free_chat_limit integer not null default 10 check(free_chat_limit>=0),
 plus_chat_limit integer not null default 100 check(plus_chat_limit>=0),
 demo_enabled boolean not null default false
);
insert into public.billing_config(id) values(1);
create table public.subscriptions (
 user_id uuid primary key references auth.users(id) on delete cascade,
 plan text not null default 'free' check(plan in ('free','plus')),
 status text not null default 'active' check(status in ('active','cancelled','expired')),
 billing_cycle text check(billing_cycle in ('monthly','yearly')),
 preferred_cycle text not null default 'monthly' check(preferred_cycle in ('monthly','yearly')),
 activated_at timestamptz not null default now(),
 expires_at timestamptz,
 payment_mode text not null default 'none' check(payment_mode in ('none','demo','gateway')),
 check(plan='free' or (expires_at is not null and billing_cycle is not null))
);
create table public.billing_orders (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 billing_cycle text not null check(billing_cycle in ('monthly','yearly')), amount_bdt integer not null check(amount_bdt>0),
 payment_mode text not null default 'demo' check(payment_mode in ('demo','gateway')),
 payment_method text check(payment_method in ('bkash','nagad','card')),
 status text not null default 'pending' check(status in ('pending','paid','expired')),
 created_at timestamptz not null default now(), paid_at timestamptz,
 expires_at timestamptz not null default now()+interval '15 minutes'
);
alter table public.billing_config enable row level security;
alter table public.subscriptions enable row level security;
alter table public.billing_orders enable row level security;
revoke all on public.billing_config,public.subscriptions,public.billing_orders from public,anon,authenticated;
grant select on public.subscriptions,public.billing_orders to authenticated;
grant select,insert,update,delete on public.billing_config,public.subscriptions,public.billing_orders to service_role;
create policy subscription_owner_read on public.subscriptions for select to authenticated using ((select auth.uid())=user_id);
create policy billing_order_owner_read on public.billing_orders for select to authenticated using ((select auth.uid())=user_id);
insert into public.subscriptions(user_id) select id from auth.users on conflict do nothing;
create function public.init_free_subscription() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.subscriptions(user_id) values(new.id) on conflict do nothing; return new; end $$;
revoke all on function public.init_free_subscription() from public,anon,authenticated;
create trigger init_free_subscription after insert on auth.users for each row execute function public.init_free_subscription();
create function public.billing_state(p_user uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.subscriptions; c public.billing_config; used int; effective text;
begin
 insert into public.subscriptions(user_id) values(p_user) on conflict do nothing;
 update public.subscriptions set status='expired' where user_id=p_user and plan='plus' and expires_at<=now() and status<>'expired';
 select * into s from public.subscriptions where user_id=p_user;
 select * into c from public.billing_config where id=1;
 select coalesce(count,0) into used from private.ai_usage where user_id=p_user and kind='chat' and usage_day=(now() at time zone 'UTC')::date;
 effective:=case when s.plan='plus' and s.expires_at>now() and s.status in ('active','cancelled') then 'plus' else 'free' end;
 return jsonb_build_object('plan',effective,'subscription',to_jsonb(s)-'user_id','pricing',jsonb_build_object('monthly',c.monthly_bdt,'yearly',c.yearly_bdt),'demo_enabled',c.demo_enabled,'usage',jsonb_build_object('chat_used',least(coalesce(used,0),case when effective='plus' then c.plus_chat_limit else c.free_chat_limit end),'chat_limit',case when effective='plus' then c.plus_chat_limit else c.free_chat_limit end,'free_chat_limit',c.free_chat_limit,'plus_chat_limit',c.plus_chat_limit));
end $$;
create function public.billing_checkout(p_user uuid,p_cycle text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare c public.billing_config; o public.billing_orders; st jsonb;
begin
 st:=public.billing_state(p_user);
 select * into c from public.billing_config where id=1;
 if not c.demo_enabled then raise exception 'Demo checkout disabled';end if;
 if st->>'plan'='plus' then raise exception 'Plus is already active';end if;
 if p_cycle not in ('monthly','yearly') then raise exception 'Invalid billing cycle';end if;
 update public.billing_orders set status='expired' where user_id=p_user and status='pending';
 insert into public.billing_orders(user_id,billing_cycle,amount_bdt) values(p_user,p_cycle,case when p_cycle='monthly' then c.monthly_bdt else c.yearly_bdt end) returning * into o;
 return to_jsonb(o)-'user_id';
end $$;
create function public.billing_simulate(p_user uuid,p_order uuid,p_method text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare o public.billing_orders; s public.subscriptions;
begin
 if not exists(select 1 from public.billing_config where id=1 and demo_enabled) then raise exception 'Demo checkout disabled';end if;
 if p_method not in ('bkash','nagad','card') then raise exception 'Invalid demo method';end if;
 perform public.billing_state(p_user);
 select * into s from public.subscriptions where user_id=p_user for update;
 select * into o from public.billing_orders where user_id=p_user and id=p_order for update;
 if not found then raise exception 'Order not found';end if;
 if o.status='paid' then return public.billing_state(p_user);end if;
 if o.status<>'pending' or o.expires_at<=now() then raise exception 'Order expired';end if;
 if s.plan='plus' and s.expires_at>now() then raise exception 'Plus is already active';end if;
 update public.billing_orders set status='paid',paid_at=now(),payment_method=p_method where id=o.id;
 update public.subscriptions set plan='plus',status='active',billing_cycle=o.billing_cycle,preferred_cycle=o.billing_cycle,activated_at=now(),expires_at=now()+case when o.billing_cycle='monthly' then interval '1 month' else interval '1 year' end,payment_mode='demo' where user_id=p_user;
 return public.billing_state(p_user);
end $$;
create function public.billing_manage(p_user uuid,p_action text,p_cycle text default null) returns jsonb language plpgsql security invoker set search_path='' as $$
begin
 perform public.billing_state(p_user);
 if p_action='cancel' then update public.subscriptions set status='cancelled' where user_id=p_user and plan='plus' and status='active' and expires_at>now();
 elsif p_action='preference' and p_cycle in ('monthly','yearly') then update public.subscriptions set preferred_cycle=p_cycle where user_id=p_user;
 else raise exception 'Invalid subscription action';end if;
 return public.billing_state(p_user);
end $$;
revoke all on function public.billing_state(uuid),public.billing_checkout(uuid,text),public.billing_simulate(uuid,uuid,text),public.billing_manage(uuid,text,text) from public,anon,authenticated;
grant execute on function public.billing_state(uuid),public.billing_checkout(uuid,text),public.billing_simulate(uuid,uuid,text),public.billing_manage(uuid,text,text) to service_role;
-- Enable demo mode explicitly in the authorized QA environment only. Production defaults to false.
;
