-- Email reminders: which tickets need one, and which were already sent.
alter table public.violations
  add column new_emailed_at timestamptz,
  add column due_emailed_at timestamptz;

-- Tickets to email about now. A ticket qualifies when
--   it is unpaid and appeared since the vehicle was added, and nobody has looked at it yet, or
--   it is unpaid and its due date (30 days after issue) is within the next 7 days.
-- Each reason sends one email only. Amounts must be fresh, so nobody is chased for a paid ticket.
create function public.tickets_to_email()
returns table (
  violation_id uuid, user_id uuid, email text, plate text, state text, ticket_number text,
  description text, issued_on date, place text, amount_due numeric, due_on date,
  is_new boolean, is_due_soon boolean
)
language sql stable security definer set search_path = '' as $$
  with tickets as (
    select t.*, t.issued_on + 30 as due_on,
      t.seen_at is null and t.new_emailed_at is null as is_new,
      t.due_emailed_at is null
        and t.issued_on + 30 - (now() at time zone 'America/New_York')::date between 0 and 7
        as is_due_soon
    from public.violations t
    where t.amount_due > 0
  )
  select t.id, v.user_id, u.email::text, v.plate, v.state, t.source_id, t.description,
    t.issued_on, t.place, t.amount_due, t.due_on, t.is_new, t.is_due_soon
  from tickets t
  join public.vehicles v on v.id = t.vehicle_id
  join auth.users u on u.id = v.user_id
  where (t.is_new or t.is_due_soon)
    and v.last_checked_at > now() - interval '24 hours'
    and u.email <> '' and u.email_confirmed_at is not null
  order by v.user_id, t.issued_on desc, t.id
$$;

create function public.mark_tickets_emailed(new_ids uuid[], due_ids uuid[])
returns void language sql security definer set search_path = '' as $$
  update public.violations set
    new_emailed_at = case when id = any (new_ids) then now() else new_emailed_at end,
    due_emailed_at = case when id = any (due_ids) then now() else due_emailed_at end
  where id = any (new_ids || due_ids)
$$;

-- A password that only the database and our server share. It is made here at random,
-- kept in Supabase's encrypted Vault, and never written in the code.
select vault.create_secret(
  replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'daily_token'
);

create function public.is_daily_token(token text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from vault.decrypted_secrets s
    where s.name = 'daily_token' and s.decrypted_secret = token
  )
$$;

-- These read across everyone's data, so only our server may use them, never the app.
revoke execute on function public.tickets_to_email(), public.mark_tickets_emailed(uuid[], uuid[]),
  public.is_daily_token(text) from public, anon, authenticated;
grant execute on function public.tickets_to_email(), public.mark_tickets_emailed(uuid[], uuid[]),
  public.is_daily_token(text) to service_role;
