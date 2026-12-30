// The real version: login, vehicles and violations, through Supabase.
// It never says which user it is asking for. The database works that out from the
// login and applies the rules in supabase/migrations.
import { createClient, type AuthError } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { currentDevice, turnOffDevice } from '../notifications';
import { searchNyc } from '../search';
import type { ReminderKind } from '../types';
import { finishGoogleSignIn, signInWithGoogle } from './google';
import { sessionStorage } from './session-storage';
import { FriendlyError, type Backend, type ReminderChanges } from './types';

type ViolationRow = {
  id: string;
  vehicle_id: string;
  source_id: string;
  description: string;
  issued_on: string;
  place: string;
  amount_due: number;
  paid_amount: number;
  status: 'due' | 'paid' | 'closed';
  seen_at: string | null;
};

type ReminderRow = {
  id: string;
  vehicle_id: string;
  kind: ReminderKind;
  expires_on: string;
  month_only: boolean;
  company: string;
  effective_on: string | null;
  reference_last4: string;
  reminders_on: boolean;
  remind_days: number[];
  seen_step: number | null;
};

const loginMessages: Record<string, string> = {
  otp_expired: 'That code is wrong or has expired. Check it, or ask for a new one.',
  over_email_send_rate_limit: 'Please wait a minute before asking for another code.',
  over_sms_send_rate_limit: 'Please wait a minute before asking for another code.',
  over_request_rate_limit: 'Too many tries. Please wait a few minutes.',
  captcha_failed: 'The robot check did not pass. Refresh the page and try again.',
  email_address_invalid: 'That email address does not look right.',
  email_address_not_authorized: 'We cannot send email to that address yet.',
  phone_provider_disabled: 'Phone login is not ready yet. Please use your email.',
};

function checkLogin(error: AuthError | null) {
  if (!error) return;
  const message = error.code ? loginMessages[error.code] : undefined;
  throw message ? new FriendlyError(message) : error;
}

/** Emails ignore capital letters; US phone numbers need +1 in front. */
function identify(method: 'email' | 'phone', contact: string) {
  if (method === 'email') return { email: contact.trim().toLowerCase() };
  const digits = contact.replace(/\D/g, '');
  return { phone: digits.length === 10 ? `+1${digits}` : `+${digits}` };
}

export function createSupabaseBackend(url: string, publishableKey: string): Backend {
  const client = createClient(url, publishableKey, {
    auth: {
      storage: sessionStorage,
      persistSession: true,
      autoRefreshToken: true,
      // Google sign-in ends with a one-time code. It is useless without a matching secret that
      // never left this device (called PKCE).
      flowType: 'pkce',
      detectSessionInUrl: false,
    },
  });

  const backFromGoogle = finishGoogleSignIn(client).catch(() => false);
  let toldAboutGoogle = false;

  // Phones pause apps in the background, so renew the login only while the app is open.
  if (Platform.OS !== 'web') {
    AppState.addEventListener('change', (state) => {
      if (state === 'active') client.auth.startAutoRefresh();
      else client.auth.stopAutoRefresh();
    });
  }

  async function removeDevice(endpoint: string) {
    const { error } = await client.rpc('remove_push_device', { endpoint });
    if (error) throw error;
  }

  // The next person to use this device must not get this person's reminders. Signing out should
  // still work without a connection, so this gives up after a few seconds.
  async function forgetThisDevice() {
    const work = async () => {
      const device = await currentDevice();
      if (!device) return;
      await Promise.allSettled([removeDevice(device.endpoint), turnOffDevice()]);
    };
    await Promise.race([
      work().catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 4000)),
    ]);
  }

  // The database hands over at most 1,000 rows at a time, so keep asking until there are no more.
  async function loadViolations() {
    const pageSize = 1000;
    for (let rows: ViolationRow[] = []; ; ) {
      const { data, error } = await client
        .from('violations')
        .select(
          'id, vehicle_id, source_id, description, issued_on, place, amount_due, paid_amount, status, seen_at',
        )
        .order('issued_on', { ascending: false })
        .order('id')
        .range(rows.length, rows.length + pageSize - 1);
      if (error) throw error;
      rows = [...rows, ...data];
      if (data.length < pageSize) return rows;
    }
  }

  return {
    isSample: false,
    watchSignedIn(onChange) {
      let signedIn = false;
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        signedIn = !!session;
        // Wait for Google's answer first, so the welcome screen does not flash by.
        backFromGoogle.then(() => onChange(signedIn));
      });
      return () => data.subscription.unsubscribe();
    },
    async me() {
      const { data } = await client.auth.getSession();
      const user = data.session?.user;
      const name = user?.user_metadata.full_name;
      return { name: typeof name === 'string' ? name : '', email: user?.email ?? '' };
    },
    async sendCode(method, contact, robotAnswer) {
      const { error } = await client.auth.signInWithOtp({
        ...identify(method, contact),
        options: { captchaToken: robotAnswer },
      } as Parameters<typeof client.auth.signInWithOtp>[0]);
      checkLogin(error);
    },
    async checkCode(method, contact, code) {
      const who = identify(method, contact);
      const { error } = await client.auth.verifyOtp(
        'email' in who
          ? { email: who.email!, token: code, type: 'email' }
          : { phone: who.phone, token: code, type: 'sms' },
      );
      checkLogin(error);
    },
    async googleReady() {
      const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: publishableKey } });
      if (!response.ok) return false;
      return (await response.json()).external?.google === true;
    },
    async googleFailed() {
      const failed = !(await backFromGoogle) && !toldAboutGoogle;
      if (failed) toldAboutGoogle = true;
      return failed;
    },
    signInWithGoogle: () => signInWithGoogle(client),
    search: searchNyc,
    async signOut() {
      await forgetThisDevice();
      // "local" signs out this device only, and works without a connection.
      const { error } = await client.auth.signOut({ scope: 'local' });
      checkLogin(error);
    },
    async deleteAccount() {
      // The database works out who is asking from their login, so this can only erase their own.
      const { error } = await client.rpc('delete_my_account');
      if (error) throw error;
      await turnOffDevice().catch(() => {});
      await client.auth.signOut({ scope: 'local' });
    },
    async load() {
      const [vehicles, violations, reminders] = await Promise.all([
        client
          .from('vehicles')
          .select('id, plate, state, nickname, last_checked_at, make, model, year, vin_last4')
          .order('created_at'),
        loadViolations(),
        client
          .from('vehicle_reminders')
          .select(
            'id, vehicle_id, kind, expires_on, month_only, company, effective_on, reference_last4, reminders_on, remind_days, seen_step',
          ),
      ]);
      if (vehicles.error) throw vehicles.error;
      if (reminders.error) throw reminders.error;
      return {
        vehicles: vehicles.data.map(({ last_checked_at, vin_last4, ...vehicle }) => ({
          ...vehicle,
          lastCheckedAt: last_checked_at,
          vinLast4: vin_last4,
        })),
        reminders: (reminders.data as ReminderRow[]).map((row) => ({
          id: row.id,
          vehicleId: row.vehicle_id,
          kind: row.kind,
          expiresOn: row.expires_on,
          monthOnly: row.month_only,
          company: row.company,
          effectiveOn: row.effective_on,
          referenceLast4: row.reference_last4,
          remindersOn: row.reminders_on,
          remindDays: row.remind_days,
          seenStep: row.seen_step,
        })),
        violations: violations.map((row) => ({
          id: row.id,
          vehicleId: row.vehicle_id,
          ticketNumber: row.source_id,
          description: row.description,
          issuedOn: row.issued_on,
          place: row.place,
          amountDue: Number(row.amount_due),
          paidAmount: Number(row.paid_amount),
          status: row.status,
          isNew: row.seen_at === null,
        })),
      };
    },
    async addVehicle(vehicle) {
      const { data, error } = await client.from('vehicles').insert(vehicle).select('id').single();
      if (error?.code === '23505') throw new FriendlyError('You already added this plate.');
      if (error?.message === 'vehicle_limit') {
        throw new FriendlyError('You can add up to 20 vehicles. Remove one to add another.');
      }
      if (error) throw error;
      return data.id;
    },
    async describeVehicle(id, { vinLast4, ...details }) {
      const { error } = await client
        .from('vehicles')
        .update({ ...details, ...(vinLast4 === undefined ? {} : { vin_last4: vinLast4 }) })
        .eq('id', id);
      if (error) throw error;
    },
    async saveReminder(reminder) {
      const { error } = await client.from('vehicle_reminders').upsert(
        {
          vehicle_id: reminder.vehicleId,
          kind: reminder.kind,
          expires_on: reminder.expiresOn,
          month_only: reminder.monthOnly,
          company: reminder.company,
          effective_on: reminder.effectiveOn,
          reference_last4: reminder.referenceLast4,
        },
        { onConflict: 'vehicle_id,kind' },
      );
      if (error) throw error;
    },
    async changeReminder(id, { remindersOn, remindDays, seenStep }: ReminderChanges) {
      const { error } = await client
        .from('vehicle_reminders')
        // Whatever is left out is not sent, so it stays as it was.
        .update({ reminders_on: remindersOn, remind_days: remindDays, seen_step: seenStep })
        .eq('id', id);
      if (error) throw error;
    },
    async removeReminder(id) {
      const { error } = await client.from('vehicle_reminders').delete().eq('id', id);
      if (error) throw error;
    },
    async checkViolations() {
      // Runs on our server (supabase/functions/check-violations), which talks to NYC.
      const { data, error } = await client.functions.invoke('check-violations');
      if (error) throw error;
      return { failed: data.failed };
    },
    async removeVehicle(id) {
      const { error } = await client.from('vehicles').delete().eq('id', id);
      if (error) throw error;
    },
    async pushKey() {
      const { data, error } = await client.functions.invoke('notifications', {
        body: { action: 'key' },
      });
      if (error) throw error;
      return data.publicKey;
    },
    async saveDevice(device) {
      const { error } = await client.rpc('save_push_device', device);
      if (error) throw error;
    },
    removeDevice,
    async testDevice(endpoint) {
      const { data, error } = await client.functions.invoke('notifications', {
        body: { action: 'test', endpoint },
      });
      if (error) throw error;
      return data.sent > 0;
    },
    async markSeen(vehicleId) {
      const { error } = await client
        .from('violations')
        .update({ seen_at: new Date().toISOString() })
        .eq('vehicle_id', vehicleId)
        .is('seen_at', null);
      if (error) throw error;
    },
  };
}
