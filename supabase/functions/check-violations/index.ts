// Checks the signed-in person's vehicles against NYC's records and saves what it finds.
// The app asks for this after sign-in and after a vehicle is added.
import { createClient } from 'npm:@supabase/supabase-js@2';

import { checkAll, needsCheck, type Vehicle } from '../_shared/check.ts';

const MOST_VEHICLES = 25;

const url = Deno.env.get('SUPABASE_URL')!;
const publishableKey = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')!).default;
const secretKey = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!).default;
const noSession = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, secretKey, noSession);

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers });
  if (request.method !== 'POST') {
    return Response.json({ error: 'Use POST' }, { status: 405, headers });
  }

  // Find out who is asking from their login, never from what the request claims.
  const authorization = request.headers.get('Authorization') ?? '';
  const asPerson = createClient(url, publishableKey, {
    ...noSession,
    global: { headers: { Authorization: authorization } },
  });
  const { data: login } = await asPerson.auth.getUser(authorization.replace(/^Bearer /i, ''));
  if (!login.user) return Response.json({ error: 'Sign in first' }, { status: 401, headers });

  // Read as the person, so the database rules decide which vehicles they get.
  const { data, error } = await asPerson
    .from('vehicles')
    .select('id, plate, state, last_checked_at')
    .order('last_checked_at', { nullsFirst: true })
    .limit(MOST_VEHICLES);
  if (error) {
    console.error('Could not read vehicles', error.message);
    return Response.json({ error: 'Try again later' }, { status: 500, headers });
  }

  const { checked, failed } = await checkAll(admin, (data as Vehicle[]).filter(needsCheck));
  return Response.json({ checked, failed }, { headers });
});
