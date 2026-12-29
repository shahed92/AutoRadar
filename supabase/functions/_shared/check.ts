// Compares vehicles with NYC's records and saves what it finds. Used when someone opens
// the app (check-violations) and by the daily check (daily-reminders).
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

import { lookUp } from './nyc.ts';

const HOUR = 60 * 60 * 1000;
// NYC changes its records at most once a day, so asking more often finds nothing new.
export const CHECK_AGAIN_AFTER = 6 * HOUR;
const SAVE_AT_ONCE = 1000;
const LOOK_UP_AT_ONCE = 5;

export type Vehicle = {
  id: string;
  plate: string;
  state: string;
  last_checked_at: string | null;
};

export function needsCheck(vehicle: Vehicle) {
  return (
    !vehicle.last_checked_at ||
    Date.now() - Date.parse(vehicle.last_checked_at) > CHECK_AGAIN_AFTER
  );
}

async function check(admin: SupabaseClient, vehicle: Vehicle) {
  const found = await lookUp(vehicle.plate, vehicle.state);

  const rows = found.map((v) => ({
    ...v,
    vehicle_id: vehicle.id,
    // Tickets that existed before the vehicle was added are not news.
    ...(vehicle.last_checked_at ? {} : { seen_at: new Date().toISOString() }),
  }));

  for (let i = 0; i < rows.length; i += SAVE_AT_ONCE) {
    const { error } = await admin
      .from('violations')
      .upsert(rows.slice(i, i + SAVE_AT_ONCE), { onConflict: 'vehicle_id,source,source_id' });
    if (error) throw error;
  }
  if (rows.length > 0) {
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
    .update({ last_checked_at: new Date().toISOString() })
    .eq('id', vehicle.id);
  if (error) throw error;
}

/** Stops starting new lookups after `stopAt`; whatever is left waits for the next run. */
export async function checkAll(admin: SupabaseClient, vehicles: Vehicle[], stopAt = Infinity) {
  let checked = 0;
  let failed = 0;
  for (let i = 0; i < vehicles.length && Date.now() < stopAt; i += LOOK_UP_AT_ONCE) {
    const batch = vehicles.slice(i, i + LOOK_UP_AT_ONCE);
    const results = await Promise.allSettled(batch.map((vehicle) => check(admin, vehicle)));
    for (const result of results) {
      if (result.status === 'fulfilled') {
        checked++;
      } else {
        failed++;
        // The plate is left out of the log on purpose.
        console.error('Check failed', result.reason?.message ?? result.reason);
      }
    }
  }
  return { checked, failed };
}
