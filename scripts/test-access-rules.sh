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
create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
-- Stand-ins for the Vault and the scheduler, which need Supabase's own extensions.
create schema vault; create schema cron;
create table vault.decrypted_secrets (name text, decrypted_secret text);
create function vault.create_secret(secret text, name text) returns void language sql as
  $$ insert into vault.decrypted_secrets values (name, secret) $$;
create function cron.schedule(name text, at text, command text) returns void language sql as $$ select $$;
SQL
for file in supabase/migrations/*.sql; do sed "/^create extension/d" "$file" | run -o /dev/null; done
for file in supabase/tests/*.sql; do
  run -o /dev/null -f "$file" 2>&1 | sed 's/^.*NOTICE:  //'
done
echo "All access checks passed."
