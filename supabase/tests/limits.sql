-- Checks the 20 vehicle limit and account deletion. Everything is undone at the end.
begin;
do $t$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  n int;
begin
  insert into auth.users (id, email) values (a, 'a@example.invalid'), (b, 'b@example.invalid');
  insert into public.vehicles (user_id, plate, state) values (b, 'BBB1', 'NY');

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  insert into public.vehicles (plate, state) select 'A' || g, 'NY' from generate_series(1, 20) g;
  begin
    insert into public.vehicles (plate, state) values ('A21', 'NY');
    raise exception 'FAILED: a 21st vehicle was allowed';
  exception when others then
    if sqlerrm <> 'vehicle_limit' then raise; end if;
  end;
  perform public.delete_my_account();
  reset role;

  select count(*) into n from auth.users where id = a;
  if n <> 0 then raise exception 'FAILED: the account is still there'; end if;
  select count(*) into n from public.vehicles where user_id = a;
  if n <> 0 then raise exception 'FAILED: vehicles were left behind'; end if;
  select count(*) into n from public.vehicles where user_id = b;
  if n <> 1 then raise exception 'FAILED: someone else was affected'; end if;

  begin
    insert into public.vehicles (user_id, plate, state) select b, 'B' || g, 'NY' from generate_series(1, 25) g;
    raise exception 'FAILED: adding 25 at once was allowed';
  exception when others then
    if sqlerrm <> 'vehicle_limit' then raise; end if;
  end;

  set local role anon;
  begin
    perform public.delete_my_account();
    raise exception 'FAILED: signed-out visitors can call delete_my_account';
  exception when insufficient_privilege then null;
  end;
  reset role;
  raise notice 'Limits and account deletion: all passed';
end
$t$;
rollback;
