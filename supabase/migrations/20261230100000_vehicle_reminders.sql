-- Registration, insurance and inspection dates, and the reminders before they run out.
-- Only details that the person confirmed are kept. Photos never reach our server.

-- What is known about each vehicle, to recognize it in the next photo. Never the full VIN.
alter table public.vehicles
  add column make text not null default '' check (char_length(make) <= 30),
  add column model text not null default '' check (char_length(model) <= 30),
  add column year smallint check (year between 1900 and 2100),
  add column vin_last4 text not null default '' check (vin_last4 ~ '^([A-Z0-9]{4})?$');

-- People can change these four details, but still not the plate or anything else.
grant update (make, model, year, vin_last4) on public.vehicles to authenticated;
create policy "Describe own vehicles" on public.vehicles
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.vehicle_reminders (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  kind text not null check (kind in ('registration', 'insurance', 'inspection')),
  expires_on date not null check (expires_on between '2000-01-01' and '2099-12-31'),
  -- The document gave only a month, so expires_on is that month's last day.
  month_only boolean not null default false,
  company text not null default '' check (char_length(company) <= 60),
  effective_on date,
  -- The end of the policy or sticker number, never all of it.
  reference_last4 text not null default '' check (reference_last4 ~ '^[A-Z0-9]{0,4}$'),
  reminders_on boolean not null default true,
  remind_days smallint[] not null default '{60,30,15,7,1,0}'
    check (remind_days <@ '{60,30,15,7,1,0}'::smallint[] and cardinality(remind_days) <= 6),
  -- The last step the person pressed "Got it" on in the app.
  seen_step smallint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One of each kind, so a renewal replaces the old date and its reminders.
  unique (vehicle_id, kind)
);

-- Which reminders were sent. It remembers the date they were about, so a new date starts afresh
-- and the same date never repeats.
create table public.vehicle_reminder_notices (
  reminder_id uuid not null references public.vehicle_reminders (id) on delete cascade,
  expires_on date not null,
  step smallint not null,
  emailed_at timestamptz,
  pushed_at timestamptz,
  primary key (reminder_id, expires_on, step)
);

alter table public.vehicle_reminders enable row level security;
alter table public.vehicle_reminder_notices enable row level security;
revoke all on public.vehicle_reminders, public.vehicle_reminder_notices from public, anon, authenticated;

grant select, delete on public.vehicle_reminders to authenticated;
grant insert (vehicle_id, kind, expires_on, month_only, company, effective_on, reference_last4)
  on public.vehicle_reminders to authenticated;
grant update (vehicle_id, kind, expires_on, month_only, company, effective_on, reference_last4,
  reminders_on, remind_days, seen_step) on public.vehicle_reminders to authenticated;
grant select on public.vehicle_reminders to service_role;

create policy "Own vehicle reminders" on public.vehicle_reminders
  for all to authenticated
  using (
    exists (
      select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = (select auth.uid())
    )
  );

create function public.vehicle_reminder_changed()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.expires_on <> old.expires_on then
    new.seen_step := null;
  end if;
  return new;
end
$$;
revoke execute on function public.vehicle_reminder_changed() from public, anon, authenticated;
create trigger vehicle_reminder_changed before update on public.vehicle_reminders
  for each row execute function public.vehicle_reminder_changed();

-- Reminders to send now. Nothing is planned ahead: this looks at the dates as they are today, so
-- changing or removing a date also cancels its old reminders.
-- A step can go out up to 2 days late, in case the daily check did not run. A date saved long
-- after a step has passed waits for the next step.
create function public.vehicle_reminders_due()
returns table (
  reminder_id uuid, user_id uuid, email text, plate text, state text, nickname text, kind text,
  expires_on date, month_only boolean, step smallint, days_left integer,
  need_email boolean, need_push boolean
)
language sql stable security definer set search_path = '' as $$
  with reached as (
    select r.*, r.expires_on - (now() at time zone 'America/New_York')::date as days_left
    from public.vehicle_reminders r where r.reminders_on
  ), steps as (
    select r.*, (select min(d) from unnest(r.remind_days) d where d >= greatest(r.days_left, 0)) as step
    from reached r
  )
  select s.id, v.user_id, u.email::text, v.plate, v.state, v.nickname, s.kind, s.expires_on,
    s.month_only, s.step, s.days_left, n.emailed_at is null,
    n.emailed_at is null and n.pushed_at is null
      and exists (select 1 from public.push_devices p where p.user_id = v.user_id)
  from steps s
  join public.vehicles v on v.id = s.vehicle_id
  join auth.users u on u.id = v.user_id
  left join public.vehicle_reminder_notices n
    on n.reminder_id = s.id and n.expires_on = s.expires_on and n.step = s.step
  where s.days_left between s.step - 2 and s.step
    and n.emailed_at is null
    and u.email <> '' and u.email_confirmed_at is not null
  order by v.user_id, s.expires_on, s.id
$$;

-- Takes a list of {reminder_id, expires_on, step}, and channel 'email' or 'push'.
create function public.mark_vehicle_reminders(notices jsonb, channel text)
returns void language sql security definer set search_path = '' as $$
  insert into public.vehicle_reminder_notices as n (reminder_id, expires_on, step, emailed_at, pushed_at)
  select x.reminder_id, x.expires_on, x.step,
    case when channel = 'email' then now() end, case when channel = 'push' then now() end
  from jsonb_to_recordset(notices) as x (reminder_id uuid, expires_on date, step smallint)
  join public.vehicle_reminders r on r.id = x.reminder_id -- It may have been removed meanwhile.
  on conflict (reminder_id, expires_on, step) do update set
    emailed_at = coalesce(n.emailed_at, excluded.emailed_at),
    pushed_at = coalesce(n.pushed_at, excluded.pushed_at)
$$;

revoke execute on function public.vehicle_reminders_due(), public.mark_vehicle_reminders(jsonb, text)
  from public, anon, authenticated;
grant execute on function public.vehicle_reminders_due(), public.mark_vehicle_reminders(jsonb, text)
  to service_role;
