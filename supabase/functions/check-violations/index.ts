// Checks the signed-in person's vehicles against NYC's records and saves what it finds.
// The app asks for this after sign-in and after a vehicle is added.
import { createClient } from 'npm:@supabase/supabase-js@2';

import { addUpPaid, lookUp, SOURCE } from './nyc.ts';

const HOUR = 60 * 60 * 1000;
// NYC changes its records at most once a day, so asking more often finds nothing new.
const CHECK_AGAIN_AFTER = 6 * HOUR;
const KEEP_SETTLED_FOR = 365 * 24 * HOUR;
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

type Vehicle = {
  id: string;
  plate: string;
  state: string;
  last_checked_at: string | null;
  paid_total: number | null;
};

async function check(vehicle: Vehicle) {
  const found = await lookUp(vehicle.plate, vehicle.state);

  const { data: saved, error: savedError } = await admin
    .from('violations')
    .select('source_id')
    .eq('vehicle_id', vehicle.id)
    .eq('source', SOURCE);
  if (savedError) throw savedError;
  const savedIds = new Set(saved.map((row) => row.source_id));

  // Keep everything still owed, the past year of settled ones, and updates to ones we have.
  const yearAgo = new Date(Date.now() - KEEP_SETTLED_FOR).toISOString().slice(0, 10);
  const rows = found
    .filter((v) => v.amount_due > 0 || v.issued_on >= yearAgo || savedIds.has(v.source_id))
    .map((v) => ({
      ...v,
      vehicle_id: vehicle.id,
      // Tickets that existed before the vehicle was added are not news.
      ...(vehicle.last_checked_at ? {} : { seen_at: new Date().toISOString() }),
    }));

  if (rows.length > 0) {
    const { error } = await admin
      .from('violations')
      .upsert(rows, { onConflict: 'vehicle_id,source,source_id' });
    if (error) throw error;
    // A ticket that is already settled needs no reminder.
    const { error: seenError } = await admin
      .from('violations')
      .update({ seen_at: new Date().toISOString() })
      .eq('vehicle_id', vehicle.id)
      .eq('amount_due', 0)
      .is('seen_at', null);
    if (seenError) throw seenError;
  }

  const { error } = await admin
    .from('vehicles')
    .update({ last_checked_at: new Date().toISOString(), ...addUpPaid(found) })
    .eq('id', vehicle.id);
  if (error) throw error;
}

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
    .select('id, plate, state, last_checked_at, paid_total')
    .order('last_checked_at', { nullsFirst: true })
    .limit(MOST_VEHICLES);
  if (error) {
    console.error('Could not read vehicles', error.message);
    return Response.json({ error: 'Try again later' }, { status: 500, headers });
  }

  const due = (data as Vehicle[]).filter(
    (v) =>
      !v.last_checked_at ||
      v.paid_total === null || // Checked before we started adding up payments.
      Date.now() - Date.parse(v.last_checked_at) > CHECK_AGAIN_AFTER,
  );
  let failed = 0;
  for (let i = 0; i < due.length; i += 5) {
    const results = await Promise.allSettled(due.slice(i, i + 5).map(check));
    for (const result of results) {
      if (result.status === 'rejected') {
        failed++;
        // The plate is left out of the log on purpose.
        console.error('Check failed', result.reason?.message ?? result.reason);
      }
    }
  }
  return Response.json({ checked: due.length - failed, failed }, { headers });
});
