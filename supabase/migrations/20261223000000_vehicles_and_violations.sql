-- Tables for vehicles and violations, and the rules for who can touch them.
-- "Row level security" means the database itself checks every request, so even a
-- mistake in the app cannot show one person another person's vehicles.

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plate text not null check (plate ~ '^[A-Z0-9]{2,8}$'),
  state text not null check (state ~ '^[A-Z]{2}$'),
  nickname text not null default '' check (char_length(nickname) <= 30),
  created_at timestamptz not null default now(),
  unique (user_id, plate, state)
);

-- Filled in only by our server, never by the app.
create table public.violations (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  source text not null,
  source_id text not null,
  description text not null,
  issued_on date not null,
  place text not null default '',
  fine_amount numeric(10, 2) not null default 0,
  amount_due numeric(10, 2) not null default 0,
  seen_at timestamptz,
  created_at timestamptz not null default now(),
  unique (vehicle_id, source, source_id)
);

alter table public.vehicles enable row level security;
alter table public.violations enable row level security;

-- Start from no access, then allow only what the app needs.
revoke all on public.vehicles, public.violations from anon, authenticated;

grant select, delete on public.vehicles to authenticated;
grant insert (plate, state, nickname) on public.vehicles to authenticated;
grant select on public.violations to authenticated;
grant update (seen_at) on public.violations to authenticated;
grant select, insert, update, delete on public.vehicles, public.violations to service_role;

create policy "See own vehicles" on public.vehicles
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Add own vehicles" on public.vehicles
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "Remove own vehicles" on public.vehicles
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "See violations on own vehicles" on public.violations
  for select to authenticated using (
    exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.user_id = (select auth.uid())
    )
  );

create policy "Mark violations on own vehicles as seen" on public.violations
  for update to authenticated using (
    exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.user_id = (select auth.uid())
    )
  );
