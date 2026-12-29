// Sends notifications to people's phones and computers, through Apple, Google, Mozilla or
// Microsoft. The text is encrypted, so those services pass it on without being able to read it.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { generateRequestDetails, generateVAPIDKeys } from 'npm:web-push@4.0.0';

const APP = 'https://shahed92.github.io/AutoRadar/';
const DAY = 24 * 60 * 60;

export type Device = { endpoint: string; p256dh: string; auth: string };
export type Message = { title: string; body: string };
type Keys = { publicKey: string; privateKey: string };

export async function pushKeys(admin: SupabaseClient): Promise<Keys> {
  const saved = await admin.rpc('push_keys');
  if (saved.error) throw saved.error;
  if (saved.data) return JSON.parse(saved.data);
  const made = await admin.rpc('create_push_keys', { keys: JSON.stringify(generateVAPIDKeys()) });
  if (made.error) throw made.error;
  return JSON.parse(made.data);
}

/** Returns the service's answer: 201 means it accepted the message. */
export async function sendPush(keys: Keys, device: Device, message: Message) {
  const request = generateRequestDetails(
    { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
    JSON.stringify(message),
    { vapidDetails: { subject: APP, ...keys }, TTL: DAY, urgency: 'high' },
  );
  const response = await fetch(request.endpoint, {
    method: 'POST',
    headers: request.headers as Record<string, string>,
    body: request.body,
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000),
  });
  await response.body?.cancel();
  return response.status;
}

/** Sends to every device given, and forgets devices where notifications were turned off. */
export async function sendToDevices(admin: SupabaseClient, devices: Device[], message: Message) {
  if (devices.length === 0) return 0;
  const keys = await pushKeys(admin);
  const results = await Promise.all(
    devices.map(async (device) => {
      try {
        const status = await sendPush(keys, device, message);
        if (status === 404 || status === 410) {
          await admin.from('push_devices').delete().eq('endpoint', device.endpoint);
        } else if (status >= 300) {
          // The address is left out of the log, because it identifies someone's device.
          console.error('Notification refused', new URL(device.endpoint).hostname, status);
        }
        return status < 300;
      } catch (problem) {
        console.error('Notification failed', (problem as Error).name);
        return false;
      }
    }),
  );
  return results.filter(Boolean).length;
}
