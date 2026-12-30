// The daily check. The database calls this every morning, even when nobody has the app open.
// It compares every vehicle with NYC's records, then sends notifications and emails
// about new tickets, tickets that are due soon, and vehicle dates that are about to run out.
import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@11';

import { CHECK_AGAIN_AFTER, checkAll, type Vehicle } from '../_shared/check.ts';
import { sendToDevices, type Device } from '../_shared/push.ts';
import { byPerson, writeEmail, writePush, type Ticket } from './email.ts';
import { writeVehicleEmail, writeVehiclePush, type VehicleReminder } from './vehicle-email.ts';

// Supabase's free plan stops a run after 150 seconds. The schedule runs this several times
// each morning, so anything unfinished is picked up a few minutes later.
const STOP_LOOKUPS_AFTER = 70_000;
const STOP_PUSHES_AFTER = 85_000;
const STOP_EMAILS_AFTER = 110_000;
const STOP_VEHICLE_REMINDERS_AFTER = 125_000;
const MOST_VEHICLES = 500;

const url = Deno.env.get('SUPABASE_URL')!;
const secretKey = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!).default;
const admin = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function connectToGmail() {
  const user = Deno.env.get('GMAIL_ADDRESS')?.trim();
  // Google shows app passwords with spaces that are not part of the password.
  const pass = Deno.env.get('GMAIL_APP_PASSWORD')?.replace(/\s/g, '');
  if (!user || !pass) return null;
  const mail = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 20_000,
  });
  return { mail, from: { name: 'AutoRadar', address: user } };
}

async function sendReminders(stopAt: number) {
  const { data, error } = await admin.rpc('tickets_to_email');
  if (error) throw error;
  const people = byPerson(data as Ticket[]);
  const gmail = connectToGmail();
  // Nothing is marked as sent, so these go out once email is set up.
  if (!gmail) {
    const missing = ['GMAIL_ADDRESS', 'GMAIL_APP_PASSWORD'].filter((n) => !Deno.env.get(n)?.trim());
    // Helps to spot a misspelled name. Only names are listed, never what is saved in them.
    const similar = Object.keys(Deno.env.toObject()).filter((n) =>
      /^[\w -]*gmail[\w -]*$/i.test(n),
    );
    return { sent: 0, notSent: people.length, emailReady: false, missing, similar };
  }

  let sent = 0;
  for (const tickets of people) {
    if (Date.now() > stopAt) break;
    try {
      await gmail.mail.sendMail({ from: gmail.from, to: tickets[0].email, ...writeEmail(tickets) });
    } catch (problem) {
      // Only the code is logged, because the full message can include the person's address.
      console.error('Email failed', (problem as { code?: string }).code ?? 'unknown');
      continue;
    }
    sent++;
    const { error: markError } = await admin.rpc('mark_tickets_emailed', {
      new_ids: tickets.filter((t) => t.is_new).map((t) => t.violation_id),
      due_ids: tickets.filter((t) => t.is_due_soon).map((t) => t.violation_id),
    });
    // Stop rather than risk sending the same reminders again and again.
    if (markError) throw markError;
  }
  return { sent, notSent: people.length - sent, emailReady: true };
}

/** Notifications are extra. The email is the reminder we make sure of, so these are not retried. */
async function sendPushes(stopAt: number) {
  const { data, error } = await admin.rpc('tickets_to_push');
  if (error) throw error;
  let pushed = 0;
  for (const tickets of byPerson(data as Ticket[])) {
    if (Date.now() > stopAt) break;
    const { data: devices, error: deviceError } = await admin
      .from('push_devices')
      .select('endpoint, p256dh, auth')
      .eq('user_id', tickets[0].user_id);
    if (deviceError) throw deviceError;
    // Marked first, so a problem can never repeat the same notification.
    const { error: markError } = await admin.rpc('mark_tickets_pushed', {
      new_ids: tickets.filter((t) => t.is_new).map((t) => t.violation_id),
      due_ids: tickets.filter((t) => t.is_due_soon).map((t) => t.violation_id),
    });
    if (markError) throw markError;
    pushed += await sendToDevices(admin, devices as Device[], writePush(tickets));
  }
  return pushed;
}

/** Registration, insurance and inspection dates. Separate from tickets, so neither can stop the other. */
async function sendVehicleReminders(stopAt: number) {
  const { data, error } = await admin.rpc('vehicle_reminders_due');
  if (error) throw error;
  const people = byPerson(data as VehicleReminder[]);
  const gmail = connectToGmail();
  const mark = async (items: VehicleReminder[], channel: 'email' | 'push') => {
    const notices = items.map(({ reminder_id, expires_on, step }) => ({ reminder_id, expires_on, step }));
    const { error: markError } = await admin.rpc('mark_vehicle_reminders', { notices, channel });
    // Stop rather than risk sending the same reminders again and again.
    if (markError) throw markError;
  };

  let sent = 0;
  let pushed = 0;
  for (const items of people) {
    if (Date.now() > stopAt) break;
    const forPhone = items.filter((r) => r.need_push);
    if (forPhone.length > 0) {
      const { data: devices, error: deviceError } = await admin
        .from('push_devices')
        .select('endpoint, p256dh, auth')
        .eq('user_id', items[0].user_id);
      if (deviceError) throw deviceError;
      await mark(forPhone, 'push'); // Marked first, so a problem can never repeat it.
      try {
        pushed += await sendToDevices(admin, devices as Device[], writeVehiclePush(forPhone));
      } catch (problem) {
        console.error('Vehicle notification failed', (problem as Error).message);
      }
    }
    if (!gmail) continue;
    try {
      await gmail.mail.sendMail({ from: gmail.from, to: items[0].email, ...writeVehicleEmail(items) });
    } catch (problem) {
      console.error('Vehicle email failed', (problem as { code?: string }).code ?? 'unknown');
      continue;
    }
    sent++;
    await mark(items, 'email');
  }
  return { sent, notSent: people.length - sent, pushed };
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return Response.json({ error: 'Use POST' }, { status: 405 });

  // Only our own database knows this token.
  const { data: allowed } = await admin.rpc('is_daily_token', {
    token: request.headers.get('x-daily-token') ?? '',
  });
  if (allowed !== true) return Response.json({ error: 'Not allowed' }, { status: 401 });

  const started = Date.now();
  const vehicleReminders = () =>
    sendVehicleReminders(started + STOP_VEHICLE_REMINDERS_AFTER).catch((problem) => {
      console.error('Vehicle reminders failed', (problem as Error).message);
      return { sent: 0, notSent: 1, pushed: 0 };
    });
  try {
    const before = new Date(started - CHECK_AGAIN_AFTER).toISOString();
    const { data, error } = await admin
      .from('vehicles')
      .select('id, plate, state, last_checked_at')
      .or(`last_checked_at.is.null,last_checked_at.lt.${before}`)
      .order('last_checked_at', { nullsFirst: true })
      .limit(MOST_VEHICLES);
    if (error) throw error;
    const checks = await checkAll(admin, data as Vehicle[], started + STOP_LOOKUPS_AFTER);
    const pushed = await sendPushes(started + STOP_PUSHES_AFTER).catch((problem) => {
      // A problem here must not hold up the emails.
      console.error('Notifications failed', (problem as Error).message);
      return 0;
    });
    const emails = await sendReminders(started + STOP_EMAILS_AFTER);
    const vehicles = await vehicleReminders();
    const result = { ...checks, pushed, ...emails, vehicles };
    console.log('Daily check', JSON.stringify(result));
    return Response.json(result, { status: checks.failed || emails.notSent || vehicles.notSent ? 207 : 200 });
  } catch (problem) {
    console.error('Daily check failed', (problem as Error).message);
    await vehicleReminders(); // These do not depend on tickets, so they still go out.
    return Response.json({ error: 'Daily check failed' }, { status: 500 });
  }
});
