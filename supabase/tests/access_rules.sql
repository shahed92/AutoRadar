-- Checks the access rules with two pretend people, Ana and Ben.
-- Run with scripts/test-access-rules.sh, which uses a throwaway database.
\set ON_ERROR_STOP on

create function pg_temp.sign_in(person uuid) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', person::text, false) $$;

create function pg_temp.must_fail(statement text, why text) returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when insufficient_privilege or check_violation or unique_violation then
    raise notice 'ok: %', why;
    return;
  end;
  raise exception 'NOT BLOCKED: %', why;
end $$;

create function pg_temp.must_equal(actual bigint, expected bigint, why text) returns void language plpgsql as $$
begin
  if actual is distinct from expected then
    raise exception 'WRONG: % (got %, expected %)', why, actual, expected;
  end if;
  raise notice 'ok: %', why;
end $$;

insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');

set role authenticated;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
insert into public.vehicles (plate, state) values ('BEN1', 'NY');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
insert into public.vehicles (plate, state) values ('ANA1', 'NY');

reset role;
insert into public.violations (vehicle_id, source, source_id, description, issued_on)
  select id, 'test', plate, 'Test ticket', '2026-12-01' from public.vehicles;

-- Ana is signed in.
set role authenticated;
select pg_temp.must_equal((select count(*) from public.vehicles), 1, 'Ana sees one vehicle');
select pg_temp.must_equal((select count(*) from public.vehicles where plate = 'BEN1'), 0, 'Ana cannot see Ben''s vehicle');
select pg_temp.must_equal((select count(*) from public.violations), 1, 'Ana sees only her violation');

with gone as (delete from public.vehicles where plate = 'BEN1' returning 1)
  select pg_temp.must_equal((select count(*) from gone), 0, 'Ana cannot remove Ben''s vehicle');
with seen as (update public.violations set seen_at = now() returning 1)
  select pg_temp.must_equal((select count(*) from seen), 1, 'Ana can mark only her violation as seen');

select pg_temp.must_fail($$insert into public.vehicles (user_id, plate, state) values ('00000000-0000-0000-0000-00000000000b', 'FAKE1', 'NY')$$, 'Ana cannot add a vehicle for Ben');
select pg_temp.must_fail($$update public.violations set amount_due = 0$$, 'Ana cannot change what is owed');
select pg_temp.must_fail($$insert into public.violations (vehicle_id, source, source_id, description, issued_on) select id, 'x', 'x', 'x', now() from public.vehicles$$, 'Ana cannot invent a violation');
select pg_temp.must_fail($$update public.vehicles set plate = 'NEW1'$$, 'Ana cannot change a saved plate');
select pg_temp.must_fail($$insert into public.vehicles (plate, state) values ('bad plate!', 'NY')$$, 'A badly written plate is refused');
select pg_temp.must_fail($$insert into public.vehicles (plate, state) values ('ANA1', 'NY')$$, 'The same plate cannot be added twice');

-- Nobody is signed in.
reset role;
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select pg_temp.must_fail($$select * from public.vehicles$$, 'A signed-out visitor cannot read vehicles');
select pg_temp.must_fail($$select * from public.violations$$, 'A signed-out visitor cannot read violations');

-- Deleting an account removes everything that belonged to it.
reset role;
select pg_temp.must_equal((select count(*) from public.vehicles where plate = 'BEN1'), 1, 'Ben''s vehicle is still there');
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.must_equal((select count(*) from public.violations), 1, 'Deleting Ana''s account removes her vehicles and violations');
