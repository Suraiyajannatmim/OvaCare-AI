-- Server-side rules for the Care plan and consultation credits (runs in scripts/db-test.sh).
\set ON_ERROR_STOP 1
update public.billing_config set demo_enabled = true where id = 1;
insert into auth.users(id, email) values ('11111111-1111-4111-8111-111111111111', 'qa.a@example.com'), ('22222222-2222-4222-8222-222222222222', 'qa.b@example.com');
select public.consult_seed_demo_slots() > 0 as seeded \gset
\if :seeded
\else
  \echo 'FAIL: no demo slots seeded' \quit
\endif

do $$
declare a uuid := '11111111-1111-4111-8111-111111111111'; b uuid := '22222222-2222-4222-8222-222222222222';
  st jsonb; o jsonb; s1 uuid; s2 uuid; s3 uuid; c1 jsonb; c2 jsonb; n int; ok boolean;
  procedure_expect_fail text;
begin
  -- Free user: no credits; cannot redeem.
  st := public.billing_state(a);
  assert st->>'tier' = 'free' and (st->'consultation'->>'remaining')::int = 0, 'free has no credits';
  select id into s1 from public.clinician_slots where status = 'open' and starts_at > now() + interval '2 days' order by starts_at limit 1;
  begin perform public.consult_book(a, s1, 'video', true, null, '{}'); raise exception 'FAIL free redeemed credit'; exception when others then assert sqlerrm = 'Care plan required', sqlerrm; end;

  -- Upgrade to Care via simulated checkout; backward-compatible plan flag stays 'plus'.
  o := public.billing_checkout(a, 'monthly', 'care');
  assert (o->>'amount_bdt')::int = 599, 'care monthly price';
  st := public.billing_simulate(a, (o->>'id')::uuid, 'bkash');
  assert st->>'tier' = 'care' and st->>'plan' = 'plus' and (st->'consultation'->>'remaining')::int = 1, 'care active with 1 credit: ' || st::text;

  -- Book with credit.
  c1 := public.consult_book(a, s1, 'video', true, 'Irregular cycles', '{}');
  assert c1->>'payment_type' = 'credit' and c1->>'status' = 'booked', 'booked with credit';
  assert (public.billing_state(a)->'consultation'->>'remaining')::int = 0, 'credit consumed';
  assert (select status from public.clinician_slots where id = s1) = 'booked', 'slot marked booked';

  -- Double redemption in the same month is refused.
  select id into s2 from public.clinician_slots where status = 'open' and starts_at > now() + interval '3 days' order by starts_at limit 1;
  begin perform public.consult_book(a, s2, 'video', true, null, '{}'); raise exception 'FAIL double redemption'; exception when others then assert sqlerrm = 'No credit remaining', sqlerrm; end;
  -- Another user cannot take the booked slot (double booking).
  begin perform public.consult_book(b, s1, 'video', false, null, '{}'); raise exception 'FAIL double booking'; exception when others then assert sqlerrm = 'Slot unavailable', sqlerrm; end;
  -- A user cannot cancel someone else's booking.
  begin perform public.consult_cancel(b, (c1->>'id')::uuid); raise exception 'FAIL cross-user cancel'; exception when others then assert sqlerrm = 'Not cancellable', sqlerrm; end;

  -- Reschedule keeps the credit; old slot reopens.
  c1 := public.consult_reschedule(a, (c1->>'id')::uuid, (select id from public.clinician_slots where status = 'open' and clinician_id = (c1->>'clinician_id')::uuid and starts_at > now() + interval '4 days' order by starts_at limit 1));
  assert (select status from public.clinician_slots where id = s1) = 'open', 'old slot reopened';
  assert (public.billing_state(a)->'consultation'->>'remaining')::int = 0, 'credit still used after reschedule';

  -- Early cancellation restores the credit and reopens the slot.
  c1 := public.consult_cancel(a, (c1->>'id')::uuid);
  assert c1->>'status' = 'cancelled', 'early cancel status';
  assert (public.billing_state(a)->'consultation'->>'remaining')::int = 1, 'credit restored after early cancel';

  -- Late cancellation (<12h) consumes the credit.
  select id into s3 from public.clinician_slots where status = 'open' and starts_at > now() + interval '5 days' order by starts_at limit 1;
  update public.clinician_slots set starts_at = now() + interval '3 hours', ends_at = now() + interval '3 hours 20 minutes' where id = s3;
  c2 := public.consult_book(a, s3, 'audio', true, null, '{}');
  c2 := public.consult_cancel(a, (c2->>'id')::uuid);
  assert c2->>'status' = 'cancelled_late', 'late cancel status';
  assert (public.billing_state(a)->'consultation'->>'remaining')::int = 0, 'late cancel consumes credit';

  -- Pay-per-visit (simulated) for a Free user, with an order record; refund flagged on early cancel.
  c2 := public.consult_book(b, s2, 'video', false, null, '{}');
  assert c2->>'payment_type' = 'pay_per_visit' and c2->>'payment_status' = 'demo_paid' and (c2->>'fee_bdt')::int = 600, 'pay per visit';
  assert exists (select 1 from public.billing_orders where user_id = b and plan = 'consult' and consultation_id = (c2->>'id')::uuid), 'consult order recorded';
  -- Overlap: B cannot hold two bookings at the same time.
  begin perform public.consult_book(b, (select id from public.clinician_slots where status='open' and starts_at = (c2->>'starts_at')::timestamptz limit 1), 'video', false, null, '{}'); raise exception 'FAIL overlap';
  exception when others then assert sqlerrm in ('Overlapping booking','Slot unavailable'), sqlerrm; end;
  c2 := public.consult_cancel(b, (c2->>'id')::uuid);
  assert c2->>'payment_status' = 'refund_due', 'early cancel flags refund';

  -- Sharing reports the user does not own is refused.
  begin perform public.consult_book(b, s1, 'video', false, null, array[gen_random_uuid()]); raise exception 'FAIL foreign share';
  exception when others then assert sqlerrm = 'Invalid shared report', sqlerrm; end;

  -- Too soon (<1h) is refused.
  update public.clinician_slots set starts_at = now() + interval '20 minutes', ends_at = now() + interval '40 minutes' where id = s1;
  begin perform public.consult_book(b, s1, 'video', false, null, '{}'); raise exception 'FAIL too soon'; exception when others then assert sqlerrm = 'Too soon', sqlerrm; end;

  -- Expired Care: no credits.
  update public.subscriptions set expires_at = now() - interval '1 minute' where user_id = a;
  st := public.billing_state(a);
  assert st->>'tier' = 'free' and (st->'consultation'->>'remaining')::int = 0, 'expired care has no credits';
  raise notice 'PASS consultations: free gate, care checkout, credit booking, double redemption, double booking, cross-user cancel, reschedule, early/late cancel, pay-per-visit order, overlap, foreign report share, lead time, expiry';
end $$;

-- Row-level security: B cannot read A's consultations or change status; A can edit only private notes.
do $$
declare a uuid := '11111111-1111-4111-8111-111111111111'; b uuid := '22222222-2222-4222-8222-222222222222'; n int; cid uuid;
begin
  select id into cid from public.consultations where user_id = a limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.consultations where user_id = a; assert n = 0, 'B reads A consultations';
  update public.consultations set private_notes = 'x' where id = cid; get diagnostics n = row_count; assert n = 0, 'B edits A notes';
  begin update public.consultations set status = 'completed' where user_id = b; raise exception 'FAIL status writable';
  exception when insufficient_privilege then null; end;
  begin insert into public.consultations(user_id, clinician_id, slot_id, starts_at, mode, payment_type) values (b, gen_random_uuid(), gen_random_uuid(), now(), 'video', 'pay_per_visit'); raise exception 'FAIL insert';
  exception when insufficient_privilege then null; end;
  begin perform public.consult_book(b, gen_random_uuid(), 'video', false, null, '{}'); raise exception 'FAIL rpc callable';
  exception when insufficient_privilege then null; end;
  select count(*) into n from public.clinicians; assert n = 4, 'clinicians readable';
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  update public.consultations set private_notes = 'Questions for doctor' where id = cid; get diagnostics n = row_count; assert n = 1, 'owner edits notes';
  reset role;
  raise notice 'PASS consultation RLS: cross-user read/write blocked, status and inserts not writable by users, RPCs service-role only, owner notes editable';
end $$;
