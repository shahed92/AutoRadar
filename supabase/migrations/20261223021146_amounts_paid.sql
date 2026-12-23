-- What NYC has recorded as paid: on each ticket, and in total for each vehicle.
-- The total covers every record NYC has for the plate, including old tickets we do not list.
alter table public.violations add column paid_amount numeric(10, 2) not null default 0;
alter table public.vehicles
  add column paid_total numeric(12, 2),
  add column paid_count integer;
