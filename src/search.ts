// Finds tickets by plate or ticket number, without signing in.
// The app asks NYC's public records directly. Nothing passes through our server, so there is
// nothing of ours to overload, and NYC itself limits anyone who searches too much.
import { ADDRESS, toViolation, type NycRecord } from '../supabase/functions/_shared/nyc.ts';
import type { Violation } from './types';

export type Search = { kind: 'plate' | 'ticket'; value: string };
export type Found = { plate: string; state: string; tickets: Violation[] };

const MOST_RECORDS = 5000;
const GIVE_UP_AFTER = 20_000;

/** A ticket number has 10 digits and a plate has at most 8 characters, so they cannot be confused. */
export function readSearch(text: string): Search | null {
  const value = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^\d{10}$/.test(value)) return { kind: 'ticket', value };
  if (value.length >= 2 && value.length <= 8) return { kind: 'plate', value };
  return null;
}

/**
 * NYC's own picture of a ticket. Their records list this same link for each ticket, and the only
 * thing in it that changes is the ticket number, written in base64 three times over.
 */
export function ticketPicture(ticketNumber: string) {
  const code = btoa(btoa(btoa(ticketNumber)));
  const query = `searchID=${encodeURIComponent(code)}&locationName=_____________________`;
  return `https://nycserv.nyc.gov/NYCServWeb/ShowImage?${query}`;
}

type FoundRecord = NycRecord & { plate?: string; state?: string };

/** The same plate can exist in several states, so each state is its own vehicle. Newest first. */
export function groupByVehicle(records: FoundRecord[]): Found[] {
  const vehicles = new Map<string, Found>();
  for (const record of records) {
    const ticket = toViolation(record);
    if (!ticket || !record.plate || !record.state) continue;
    const key = `${record.state} ${record.plate}`;
    const vehicle = vehicles.get(key) ?? { plate: record.plate, state: record.state, tickets: [] };
    vehicle.tickets.push({
      id: ticket.source_id,
      vehicleId: key,
      ticketNumber: ticket.source_id,
      description: ticket.description,
      issuedOn: ticket.issued_on,
      place: ticket.place,
      amountDue: ticket.amount_due,
      paidAmount: ticket.paid_amount,
      status: ticket.status as Violation['status'],
      isNew: false,
    });
    vehicles.set(key, vehicle);
  }
  const found = [...vehicles.values()];
  for (const { tickets } of found) tickets.sort((a, b) => b.issuedOn.localeCompare(a.issuedOn));
  return found.sort((a, b) => b.tickets.length - a.tickets.length);
}

export async function searchNyc({ kind, value }: Search) {
  const query = new URLSearchParams({
    [kind === 'plate' ? 'plate' : 'summons_number']: value,
    $select:
      'plate,state,summons_number,issue_date,violation,county,fine_amount,payment_amount,amount_due',
    $order: 'summons_number',
    $limit: String(MOST_RECORDS),
  });
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), GIVE_UP_AFTER);
  try {
    const response = await fetch(`${ADDRESS}?${query}`, { signal: giveUp.signal });
    if (!response.ok) throw new Error(`NYC answered ${response.status}`);
    return groupByVehicle(await response.json());
  } finally {
    clearTimeout(timer);
  }
}
