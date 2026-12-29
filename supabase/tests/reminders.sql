-- Checks who gets a reminder email, about which ticket, and that it is only once.
-- Run with scripts/test-access-rules.sh, which uses a throwaway database.
\set ON_ERROR_STOP on

create function pg_temp.must_equal(actual text, expected text, why text) returns void language plpgsql as $$
begin
  if actual is distinct from expected then
    raise exception 'WRONG: % (got %, expected %)', why, actual, expected;
  end if;
  raise notice 'ok: %', why;
end $$;
create function pg_temp.must_fail(statement text, why text) returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when insufficient_privilege then
    raise notice 'ok: %', why;
    return;
  end;
  raise exception 'NOT BLOCKED: %', why;
end $$;
create function pg_temp.waiting() returns text language sql as $$
  select coalesce(string_agg(email || ' ' || ticket_number || case when is_new then ' new' else '' end
    || case when is_due_soon then ' soon' else '' end, ', ' order by email, ticket_number), 'none')
  from public.tickets_to_email()
$$;

delete from auth.users;
insert into auth.users values
  ('00000000-0000-0000-0000-0000000000c1', 'cat@example.com', now()),
  ('00000000-0000-0000-0000-0000000000d1', 'dan@example.com', now()),
  ('00000000-0000-0000-0000-0000000000e1', 'eve@example.com', null),
  ('00000000-0000-0000-0000-0000000000f1', null, null);
insert into public.vehicles (id, user_id, plate, state, last_checked_at) values
  ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000000c1', 'CAT1', 'NY', now()),
  ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000000d1', 'DAN1', 'NY', now()),
  ('00000000-0000-0000-0000-0000000000dd', '00000000-0000-0000-0000-0000000000d1', 'DAN2', 'NY', now() - interval '2 days'),
  ('00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-0000000000e1', 'EVE1', 'NY', now()),
  ('00000000-0000-0000-0000-00000000000f', '00000000-0000-0000-0000-0000000000f1', 'FAY1', 'NY', now());

create temp table today as select (now() at time zone 'America/New_York')::date as d;
insert into public.violations (vehicle_id, source, source_id, description, issued_on, amount_due, seen_at)
select ('00000000-0000-0000-0000-0000000000' || car)::uuid, 'test', ticket, 'Test', d - age, due, seen
from today, (values
  ('0c', 'C1-new', 10, 50, null),
  ('0c', 'C2-seen', 10, 50, now()),
  ('0c', 'C3-paid', 10, 0, null),
  ('0c', 'C4-due-in-7', 23, 50, now()),
  ('0c', 'C5-due-in-8', 22, 50, now()),
  ('0c', 'C6-due-today', 30, 50, now()),
  ('0c', 'C7-overdue', 31, 50, now()),
  ('0d', 'D1-new-and-soon', 25, 50, null),
  ('dd', 'D2-old-check', 10, 50, null),
  ('0e', 'E1-unconfirmed', 10, 50, null),
  ('0f', 'F1-no-email', 10, 50, null)
) as t (car, ticket, age, due, seen);

select pg_temp.must_equal(pg_temp.waiting(),
  'cat@example.com C1-new new, cat@example.com C4-due-in-7 soon, cat@example.com C6-due-today soon, dan@example.com D1-new-and-soon new soon',
  'Only new or soon-due unpaid tickets, freshly checked, go to confirmed emails');

select public.mark_tickets_emailed(
  (select array_agg(violation_id) from public.tickets_to_email() where is_new and email like 'cat%'),
  (select array_agg(violation_id) from public.tickets_to_email() where is_due_soon and email like 'cat%'));
select pg_temp.must_equal(pg_temp.waiting(), 'dan@example.com D1-new-and-soon new soon', 'A sent reminder is not sent again, and others still wait');

update public.violations set issued_on = (select d - 25 from today) where source_id = 'C1-new';
select pg_temp.must_equal(pg_temp.waiting(), 'cat@example.com C1-new soon, dan@example.com D1-new-and-soon new soon', 'A ticket emailed as new is emailed once more when it is due soon');

select pg_temp.must_equal(public.is_daily_token('')::text, 'false', 'An empty daily token is refused');
select pg_temp.must_equal(public.is_daily_token((select decrypted_secret from vault.decrypted_secrets))::text, 'true', 'The real daily token is accepted');

set role authenticated;
select pg_temp.must_fail('select * from public.tickets_to_email()', 'A signed-in person cannot read the reminder list');
select pg_temp.must_fail($$select public.mark_tickets_emailed('{}', '{}')$$, 'A signed-in person cannot mark reminders as sent');
select pg_temp.must_fail($$select public.is_daily_token('x')$$, 'A signed-in person cannot test the daily token');
select pg_temp.must_fail($$update public.violations set new_emailed_at = now()$$, 'A signed-in person cannot change reminder dates');
reset role;
set role anon;
select pg_temp.must_fail('select * from public.tickets_to_email()', 'A signed-out visitor cannot read the reminder list');
reset role;
