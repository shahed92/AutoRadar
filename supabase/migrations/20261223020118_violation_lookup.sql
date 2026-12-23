-- When each vehicle was last compared with NYC's records, and how each ticket stands.
alter table public.vehicles add column last_checked_at timestamptz;
alter table public.violations
  add column status text not null default 'due' check (status in ('due', 'paid', 'closed'));
