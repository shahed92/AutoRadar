-- Phone and computer notifications, next to the reminder emails.

-- One row per browser or phone where someone turned notifications on. The address and keys come
-- from the browser. Anyone holding them and our own key could notify that device, so the app
-- cannot read this table at all, not even a person's own rows.
create table public.push_devices (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}=*$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{20,30}=*$'),
  created_at timestamptz not null default now(),
  -- Our server sends to this address, so only the real notification services of Apple, Google,
  -- Mozilla and Microsoft are allowed. Otherwise someone could aim our server anywhere.
  constraint known_service check (
    length(endpoint) <= 1000 and endpoint ~
    '^https://(fcm\.googleapis\.com|jmt17\.google\.com|[a-z0-9-]+\.push\.apple\.com|([a-z0-9-]+\.)?push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com)/'
  )
);
create index push_devices_user_id on public.push_devices (user_id, created_at);
alter table public.push_devices enable row level security;
revoke all on public.push_devices from public, anon, authenticated;
grant select, delete on public.push_devices to service_role;

-- Turns notifications on for the signed-in person on this device. If someone else used the
-- device before, it stops being theirs. At most 10 devices each; the oldest makes room.
create function public.save_push_device(endpoint text, p256dh text, auth text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  person uuid := auth.uid();
begin
  if person is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  insert into public.push_devices as d (endpoint, user_id, p256dh, auth)
  values (save_push_device.endpoint, person, save_push_device.p256dh, save_push_device.auth)
  on conflict on constraint push_devices_pkey do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
      created_at = now();
  delete from public.push_devices d where d.user_id = person and d.endpoint not in (
    select k.endpoint from public.push_devices k where k.user_id = person
    order by k.created_at desc, k.endpoint = save_push_device.endpoint desc limit 10
  );
end
$$;

create function public.remove_push_device(endpoint text)
returns void language sql security definer set search_path = '' as $$
  delete from public.push_devices d
  where d.endpoint = remove_push_device.endpoint and d.user_id = auth.uid()
$$;

revoke execute on function public.save_push_device(text, text, text),
  public.remove_push_device(text) from public, anon;
grant execute on function public.save_push_device(text, text, text),
  public.remove_push_device(text) to authenticated;

-- The pair of keys that proves a notification comes from AutoRadar. Our server makes them the
-- first time they are needed, and they stay in Supabase's encrypted Vault.
create function public.push_keys()
returns text language sql stable security definer set search_path = '' as $$
  select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'push_keys'
$$;

-- Keeps the first pair if two requests arrive together, and returns the pair to use.
create function public.create_push_keys(keys text)
returns text language plpgsql volatile security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('push_keys', 0));
  if not exists (select 1 from vault.decrypted_secrets s where s.name = 'push_keys') then
    perform vault.create_secret(create_push_keys.keys, 'push_keys');
  end if;
  return (select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'push_keys');
end
$$;

-- Each ticket is notified about once per reason, separately from the emails, because emails are
-- tried again when they fail.
alter table public.violations
  add column new_pushed_at timestamptz,
  add column due_pushed_at timestamptz;

-- The same tickets as the emails, for people with a device. Turning notifications on later does
-- not bring back reminders that were already emailed.
create function public.tickets_to_push()
returns table (
  violation_id uuid, user_id uuid, email text, plate text, state text, ticket_number text,
  description text, issued_on date, place text, amount_due numeric, due_on date,
  is_new boolean, is_due_soon boolean
)
language sql stable security definer set search_path = '' as $$
  select e.violation_id, e.user_id, e.email, e.plate, e.state, e.ticket_number, e.description,
    e.issued_on, e.place, e.amount_due, e.due_on,
    e.is_new and t.new_pushed_at is null, e.is_due_soon and t.due_pushed_at is null
  from public.tickets_to_email() e
  join public.violations t on t.id = e.violation_id
  where ((e.is_new and t.new_pushed_at is null) or (e.is_due_soon and t.due_pushed_at is null))
    and exists (select 1 from public.push_devices d where d.user_id = e.user_id)
  order by e.user_id, e.issued_on desc, e.violation_id
$$;

create function public.mark_tickets_pushed(new_ids uuid[], due_ids uuid[])
returns void language sql security definer set search_path = '' as $$
  update public.violations set
    new_pushed_at = case when id = any (new_ids) then now() else new_pushed_at end,
    due_pushed_at = case when id = any (due_ids) then now() else due_pushed_at end
  where id = any (new_ids || due_ids)
$$;

revoke execute on function public.push_keys(), public.create_push_keys(text),
  public.tickets_to_push(), public.mark_tickets_pushed(uuid[], uuid[])
  from public, anon, authenticated;
grant execute on function public.push_keys(), public.create_push_keys(text),
  public.tickets_to_push(), public.mark_tickets_pushed(uuid[], uuid[]) to service_role;
