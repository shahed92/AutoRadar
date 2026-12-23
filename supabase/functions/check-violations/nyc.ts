// Reads New York City's public list of parking tickets and camera violations, and
// turns each record into the shape our violations table uses.
// Source: https://data.cityofnewyork.us/d/nc67-uf89

const ADDRESS = 'https://data.cityofnewyork.us/resource/nc67-uf89.json';
const MOST_RECORDS = 5000;
export const SOURCE = 'nyc-open-data';

export type NycRecord = {
  summons_number: string;
  issue_date?: string;
  violation?: string;
  county?: string;
  fine_amount?: string;
  payment_amount?: string;
  amount_due?: string;
};

const boroughs: Record<string, string> = {
  NY: 'Manhattan', MN: 'Manhattan',
  K: 'Brooklyn', BK: 'Brooklyn', KINGS: 'Brooklyn',
  Q: 'Queens', QN: 'Queens', QNS: 'Queens',
  BX: 'Bronx', BRONX: 'Bronx',
  R: 'Staten Island', ST: 'Staten Island', RICH: 'Staten Island',
};

const plainNames: Record<string, string> = {
  'PHTO SCHOOL ZN SPEED VIOLATION': 'Speed camera in a school zone',
  'FAILURE TO STOP AT RED LIGHT': 'Red light camera',
  'BUS LANE VIOLATION': 'Bus lane camera',
  'MOBILE BUS LANE VIOLATION': 'Bus lane camera',
  'NO PARKING-STREET CLEANING': 'No parking, street cleaning',
  'NO PARKING-DAY/TIME LIMITS': 'No parking at this time',
  'NO STANDING-DAY/TIME LIMITS': 'No standing at this time',
  'NO STOPPING-DAY/TIME LIMITS': 'No stopping at this time',
  'NO STANDING-BUS STOP': 'No standing, bus stop',
  'FAIL TO DSPLY MUNI METER RECPT': 'No meter receipt shown',
  'FAIL TO DISP. MUNI METER RECPT': 'No meter receipt shown',
  'EXPIRED MUNI METER': 'Expired meter',
  'EXPIRED METER-COMM METER ZONE': 'Expired meter, commercial zone',
  'FIRE HYDRANT': 'Parked at a fire hydrant',
  'INSP. STICKER-EXPIRED/MISSING': 'Inspection sticker expired or missing',
  'REG. STICKER-EXPIRED/MISSING': 'Registration sticker expired or missing',
  'FRONT OR BACK PLATE MISSING': 'Front or back plate missing',
};

function describe(name = '') {
  if (plainNames[name]) return plainNames[name];
  const words = name.trim().toLowerCase();
  return words ? words[0].toUpperCase() + words.slice(1) : 'Violation';
}

/** NYC writes dates as 12/16/2026; the database wants 2026-12-16. */
function toDate(text = '') {
  const match = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return match ? `${match[3]}-${match[1]}-${match[2]}` : null;
}

export function toViolation(record: NycRecord) {
  const issuedOn = toDate(record.issue_date);
  if (!record.summons_number || !issuedOn) return null;
  // NYC leaves the amounts blank when a ticket has expired, so blank means nothing is owed.
  const amountDue = Math.max(0, Number(record.amount_due ?? 0));
  const paidAmount = Math.max(0, Number(record.payment_amount ?? 0));
  return {
    source: SOURCE,
    source_id: record.summons_number,
    description: describe(record.violation),
    issued_on: issuedOn,
    place: boroughs[(record.county ?? '').toUpperCase()] ?? '',
    fine_amount: Number(record.fine_amount ?? 0),
    amount_due: amountDue,
    paid_amount: paidAmount,
    status: amountDue > 0 ? 'due' : paidAmount > 0 ? 'paid' : 'closed',
  };
}

/** Adds up in cents, because adding dollars with decimals can drift by a cent. */
export function addUpPaid(violations: { paid_amount: number }[]) {
  const paid = violations.filter((v) => v.paid_amount > 0);
  const cents = paid.reduce((sum, v) => sum + Math.round(v.paid_amount * 100), 0);
  return { paid_total: cents / 100, paid_count: paid.length };
}

/** Only the plate and state are sent to NYC, never anything about the person. */
export async function lookUp(plate: string, state: string) {
  const query = new URLSearchParams({
    plate,
    state,
    $select:
      'summons_number,issue_date,violation,county,fine_amount,payment_amount,amount_due',
    $order: 'summons_number',
    $limit: String(MOST_RECORDS),
  });
  const response = await fetch(`${ADDRESS}?${query}`, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`NYC answered ${response.status}`);
  const records: NycRecord[] = await response.json();
  if (records.length === MOST_RECORDS) console.warn('A plate has more records than we read');
  return records.map(toViolation).filter((violation) => violation !== null);
}
