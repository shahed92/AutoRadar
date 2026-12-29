-- At most 20 vehicles per person, so nobody can fill the database or slow the daily check.
create function public.limit_vehicles()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- One at a time per person, so several requests at once cannot slip past the count.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  if (select count(*) from public.vehicles where user_id = new.user_id) >= 20 then
    raise exception 'vehicle_limit' using errcode = 'P0001';
  end if;
  return new;
end
$$;

revoke execute on function public.limit_vehicles() from public, anon, authenticated;

create trigger limit_vehicles before insert on public.vehicles
  for each row execute function public.limit_vehicles();

-- Lets people erase their own account. It takes no input, so it can only ever mean the person
-- who is signed in. Their vehicles and tickets go with it ("on delete cascade").
create function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
