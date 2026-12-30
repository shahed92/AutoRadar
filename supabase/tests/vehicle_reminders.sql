-- Checks who can see and change vehicle reminders, and when each one is sent. Undone at the end.
\set ON_ERROR_STOP on
begin;
create function pg_temp.blocked(statement text, why text) returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when insufficient_privilege or check_violation or unique_violation then return; end;
  raise exception 'NOT BLOCKED: %', why;
end $$;
create function pg_temp.due() returns text language sql security definer as $$
  select coalesce(string_agg(plate || ' ' || step || case when need_push then ' push' else '' end, ', ' order by plate), 'none')
  from public.vehicle_reminders_due()
$$;
create function pg_temp.expect(expected text, why text) returns void language plpgsql as $$
begin
  if pg_temp.due() <> expected then
    raise exception 'WRONG: % (got %, expected %)', why, pg_temp.due(), expected;
  end if;
end $$;
do $t$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  car uuid := gen_random_uuid();
  other uuid := gen_random_uuid();
  d date := (now() at time zone 'America/New_York')::date;
  n int;
  t text;
  want record;
begin
  insert into auth.users values (a, 'a@example.invalid', now()), (b, 'b@example.invalid', now());
  insert into public.vehicles (id, user_id, plate, state) values (car, a, 'CARA', 'NY'), (other, b, 'CARB', 'NY');

  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  insert into public.vehicle_reminders (vehicle_id, kind, expires_on, reference_last4) values (car, 'insurance', d + 200, '1234');
  update public.vehicles set make = 'Honda', year = 2021, vin_last4 = '4352' where id = car;
  update public.vehicles set make = 'Stolen' where id = other;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAILED: changed someone else''s vehicle'; end if;
  perform pg_temp.blocked(format('insert into public.vehicle_reminders (vehicle_id, kind, expires_on) values (%L, ''insurance'', ''2027-01-01'')', other), 'a reminder on someone else''s vehicle');
  perform pg_temp.blocked(format('update public.vehicle_reminders set vehicle_id = %L', other), 'moving a reminder to someone else''s vehicle');
  perform pg_temp.blocked('update public.vehicles set vin_last4 = ''1HGCM82633A004352''', 'a full VIN');
  perform pg_temp.blocked('update public.vehicle_reminders set reference_last4 = ''4412998877''', 'a full policy number');
  perform pg_temp.blocked('update public.vehicle_reminders set remind_days = ''{45}''', 'an unknown reminder day');
  perform pg_temp.blocked('update public.vehicles set plate = ''NEW1''', 'changing a plate');
  perform pg_temp.blocked('update public.vehicles set user_id = gen_random_uuid()', 'giving a vehicle away');
  perform pg_temp.blocked('select * from public.vehicle_reminder_notices', 'reading what was sent');
  perform pg_temp.blocked('select * from public.vehicle_reminders_due()', 'reading everyone''s reminders');
  perform pg_temp.blocked('select public.mark_vehicle_reminders(''[]'', ''email'')', 'marking reminders as sent');
  perform set_config('request.jwt.claim.sub', b::text, true);
  select count(*) into n from public.vehicle_reminders;
  if n <> 0 then raise exception 'FAILED: Ben can see Ana''s reminder'; end if;
  delete from public.vehicle_reminders;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAILED: Ben can remove Ana''s reminder'; end if;
  set local role anon;
  perform pg_temp.blocked('select * from public.vehicle_reminders', 'reading while signed out');

  -- Each step goes out on its day, up to 2 days late, and at no other time.
  set local role authenticated;
  perform set_config('request.jwt.claim.sub', a::text, true);
  for want in select * from (values
    (61, 'none'), (60, 'CARA 60'), (58, 'CARA 60'), (57, 'none'), (31, 'none'), (30, 'CARA 30'), (15, 'CARA 15'),
    (8, 'none'), (7, 'CARA 7'), (4, 'none'), (1, 'CARA 1'), (0, 'CARA 0'), (-2, 'CARA 0'), (-3, 'none')
  ) as w (days, what) loop
    update public.vehicle_reminders set expires_on = d + want.days;
    perform pg_temp.expect(want.what, want.days || ' days left');
  end loop;

  -- Sent once, and a new date replaces the old one.
  update public.vehicle_reminders set expires_on = d + 7, seen_step = 7;
  update public.vehicle_reminders set seen_step = 7;
  reset role;
  insert into public.push_devices (endpoint, user_id, p256dh, auth) values ('https://web.push.apple.com/a', a, repeat('A', 87), repeat('B', 22));
  perform pg_temp.expect('CARA 7 push', 'a device adds a notification');
  select jsonb_agg(jsonb_build_object('reminder_id', reminder_id, 'expires_on', expires_on, 'step', step))::text into t from public.vehicle_reminders_due();
  perform public.mark_vehicle_reminders(t::jsonb, 'push');
  perform pg_temp.expect('CARA 7', 'a notification goes out once and the email still waits');
  perform public.mark_vehicle_reminders(t::jsonb, 'email');
  perform pg_temp.expect('none', 'an email goes out once');
  set local role authenticated;
  insert into public.vehicle_reminders (vehicle_id, kind, expires_on) values (car, 'insurance', d + 365)
    on conflict (vehicle_id, kind) do update set vehicle_id = excluded.vehicle_id, kind = excluded.kind, expires_on = excluded.expires_on;
  perform pg_temp.expect('none', 'renewing cancels the old reminders');
  if (select seen_step from public.vehicle_reminders) is not null then raise exception 'FAILED: the new date counts as seen'; end if;
  update public.vehicle_reminders set expires_on = d + 7;
  perform pg_temp.expect('none', 'going back to the same date does not repeat it');
  update public.vehicle_reminders set expires_on = d + 30, reminders_on = false;
  perform pg_temp.expect('none', 'turned off');
  update public.vehicle_reminders set reminders_on = true, remind_days = '{7,1}';
  perform pg_temp.expect('none', 'a step the person removed');
  update public.vehicle_reminders set remind_days = '{30}';
  perform pg_temp.expect('CARA 30 push', 'a step the person kept');

  perform public.delete_my_account();
  reset role;
  if exists (select 1 from public.vehicle_reminders) or exists (select 1 from public.vehicle_reminder_notices) then
    raise exception 'FAILED: reminders outlived their account';
  end if;
  perform public.mark_vehicle_reminders(t::jsonb, 'email'); -- Removed meanwhile: must not fail.
  raise notice 'Vehicle reminders: all passed';
end
$t$;
rollback;
