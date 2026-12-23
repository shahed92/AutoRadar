#!/usr/bin/env bash
# Starts a throwaway Postgres database, applies the migrations, and runs the access checks.
# Needs Postgres installed. Nothing here touches the real Supabase project.
set -euo pipefail
cd "$(dirname "$0")/.."
bin="${PG_BIN:-$(pg_config --bindir)}"
dir="$(mktemp -d)"
trap '"$bin/pg_ctl" -D "$dir/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$dir"' EXIT
"$bin/initdb" -D "$dir/data" -U postgres -A trust >/dev/null
"$bin/pg_ctl" -D "$dir/data" -o "-k $dir -c listen_addresses=''" -l "$dir/log" -w start >/dev/null
run() { "$bin/psql" -h "$dir" -U postgres -v ON_ERROR_STOP=1 -q "$@"; }

# The small part of Supabase that the rules depend on, including its habit of
# giving the app's roles broad access to new tables.
run <<'SQL'
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
SQL
for file in supabase/migrations/*.sql; do run -f "$file"; done
run -o /dev/null -f supabase/tests/access_rules.sql 2>&1 | sed 's/^.*NOTICE:  //'
echo "All access checks passed."
