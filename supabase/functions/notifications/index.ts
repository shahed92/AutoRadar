// Two small jobs for the app, for the signed-in person only:
//   { action: 'key' }             gives the public key a browser needs to turn notifications on
//   { action: 'test', endpoint }  sends a test notification to one of their own devices
import { createClient } from 'npm:@supabase/supabase-js@2';

import { pushKeys, sendToDevices, type Device } from '../_shared/push.ts';

const url = Deno.env.get('SUPABASE_URL')!;
const secretKey = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!).default;
const admin = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers });
  if (request.method !== 'POST') return reply({ error: 'Use POST' }, 405);

  // Find out who is asking from their login, never from what the request claims.
  const token = (request.headers.get('Authorization') ?? '').replace(/^Bearer /i, '');
  const { data: login } = await admin.auth.getUser(token);
  if (!login.user) return reply({ error: 'Sign in first' }, 401);

  try {
    const { action, endpoint } = await request.json().catch(() => ({}));
    if (action === 'key') return reply({ publicKey: (await pushKeys(admin)).publicKey });
    if (action === 'test' && typeof endpoint === 'string') {
      const { data, error } = await admin
        .from('push_devices')
        .select('endpoint, p256dh, auth')
        .eq('user_id', login.user.id)
        .eq('endpoint', endpoint);
      if (error) throw error;
      const sent = await sendToDevices(admin, data as Device[], {
        title: 'Notifications are on',
        body: 'AutoRadar will tell you here about new tickets and tickets that are due soon.',
      });
      return reply({ sent });
    }
    return reply({ error: 'Unknown request' }, 400);
  } catch (problem) {
    console.error('Notifications failed', (problem as Error).message);
    return reply({ error: 'Try again later' }, 500);
  }
});
