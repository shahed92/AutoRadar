-- Checks who can turn on notifications, and who gets which one. Everything is undone at the end.
\set ON_ERROR_STOP on
begin;
do $t$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  car uuid := gen_random_uuid();
  key text := repeat('A', 87);
  secret text := repeat('B', 22);
  bad text;
  n int;
begin
  insert into auth.users values (a, 'a@example.invalid', now()), (b, 'b@example.invalid', now());
  insert into public.vehicles (id, user_id, plate, state, last_checked_at) values (car, a, 'PUSH1', 'NY', now());
  insert into public.violations (vehicle_id, source, source_id, description, issued_on, amount_due)
  values (car, 'test', 'P1', 'Test', (now() at time zone 'America/New_York')::date - 25, 50);

  select count(*) into n from public.tickets_to_push() where user_id = a;
  if n <> 0 then raise exception 'FAILED: a notification without a device'; end if;

  -- Signed out
  set local role anon;
  begin
    perform public.save_push_device('https://web.push.apple.com/x', key, secret);
    raise exception 'FAILED: a signed-out visitor saved a device';
  exception when insufficient_privilege then null; end;
  reset role;

  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  foreach bad in array array['http://web.push.apple.com/x', 'https://example.com/x',
    'https://web.push.apple.com.example.com/x', 'https://web.push.apple.com@example.com/x',
    'https://example.com/#https://web.push.apple.com/', 'https://localhost/x',
    'https://web.push.apple.com:22/x'] loop
    begin
      perform public.save_push_device(bad, key, secret);
      raise exception 'FAILED: allowed the address %', bad;
    exception when check_violation then null; end;
  end loop;
  perform public.save_push_device('https://web.push.apple.com/shared', key, secret);
  perform public.save_push_device('https://web.push.apple.com/shared', key, secret);
  perform public.save_push_device('https://fcm.googleapis.com/fcm/send/' || g, key, secret) from generate_series(1, 12) g;
  perform public.save_push_device('https://updates.push.services.mozilla.com/wpush/v2/x', key, secret);
  perform public.save_push_device('https://wns2-by3p.notify.windows.com/w/?token=x', key, secret);
  begin
    perform 1 from public.push_devices;
    raise exception 'FAILED: a person can read devices';
  exception when insufficient_privilege then null; end;
  begin
    perform public.push_keys();
    raise exception 'FAILED: a person can read the sending keys';
  exception when insufficient_privilege then null; end;
  begin
    perform public.create_push_keys('x');
    raise exception 'FAILED: a person can set the sending keys';
  exception when insufficient_privilege then null; end;
  begin
    perform public.tickets_to_push();
    raise exception 'FAILED: a person can read the notification list';
  exception when insufficient_privilege then null; end;
  begin
    perform public.mark_tickets_pushed('{}', '{}');
    raise exception 'FAILED: a person can mark notifications as sent';
  exception when insufficient_privilege then null; end;
  begin
    update public.violations set new_pushed_at = now();
    raise exception 'FAILED: a person can change notification dates';
  exception when insufficient_privilege then null; end;
  reset role;
  select count(*) into n from public.push_devices where user_id = a;
  if n <> 10 then raise exception 'FAILED: % devices kept, expected 10', n; end if;

  select count(*) into n from public.tickets_to_push() where user_id = a and is_new and is_due_soon;
  if n <> 1 then raise exception 'FAILED: the ticket is not waiting'; end if;
  perform public.mark_tickets_pushed(array(select violation_id from public.tickets_to_push() where user_id = a), '{}');
  select count(*) into n from public.tickets_to_push() where user_id = a and not is_new and is_due_soon;
  if n <> 1 then raise exception 'FAILED: the due reminder should still wait, alone'; end if;
  perform public.mark_tickets_pushed('{}', array(select violation_id from public.tickets_to_push() where user_id = a));
  select count(*) into n from public.tickets_to_push() where user_id = a;
  if n <> 0 then raise exception 'FAILED: a notification would be sent twice'; end if;
  select count(*) into n from public.tickets_to_email() where user_id = a and is_new and is_due_soon;
  if n <> 1 then raise exception 'FAILED: a notification stopped the email'; end if;

  -- The device changes hands, and only its new owner can turn it off.
  delete from public.push_devices;
  set local role authenticated;
  perform public.save_push_device('https://web.push.apple.com/shared', key, secret);
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform public.remove_push_device('https://web.push.apple.com/shared');
  reset role;
  select count(*) into n from public.push_devices where user_id = a;
  if n <> 1 then raise exception 'FAILED: someone else turned off a device'; end if;
  set local role authenticated;
  perform public.save_push_device('https://web.push.apple.com/shared', key, secret);
  reset role;
  select count(*) into n from public.push_devices where user_id = b;
  if n <> 1 or exists (select 1 from public.push_devices where user_id = a) then
    raise exception 'FAILED: the device did not change hands';
  end if;
  set local role authenticated;
  perform public.delete_my_account();
  reset role;
  if exists (select 1 from public.push_devices) then raise exception 'FAILED: a device outlived its account'; end if;

  if public.create_push_keys('one') <> 'one' or public.create_push_keys('two') <> 'one' or public.push_keys() <> 'one' then
    raise exception 'FAILED: the sending keys changed';
  end if;
  raise notice 'Notifications: all passed';
end
$t$;
rollback;
