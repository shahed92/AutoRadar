-- Runs the daily check every morning. pg_cron is the alarm clock, and pg_net makes the call.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- 14:00 UTC is 9 AM in New York in winter and 10 AM in summer. It repeats every 10 minutes
-- for an hour, so a run that was cut short or failed gets another chance. A run with nothing
-- left to do sends nothing.
select cron.schedule(
  'daily-reminders',
  '0-50/10 14 * * *',
  $$
  select net.http_post(
    url := 'https://qszugfxosvciahooeouq.supabase.co/functions/v1/daily-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-daily-token',
      (select decrypted_secret from vault.decrypted_secrets where name = 'daily_token')
    ),
    timeout_milliseconds := 150000
  )
  $$
);
