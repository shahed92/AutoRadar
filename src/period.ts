// Works out which tickets belong to a chosen year or a chosen From and To date.
// Dates are kept as year-month-day text (2024-01-04), which sorts and compares correctly.
import type { Violation } from './types';

/** Both ends are included. */
export type Period = { label: string; from: string; to: string };

export function yearPeriod(year: string): Period {
  return { label: `in ${year}`, from: `${year}-01-01`, to: `${year}-12-31` };
}

/** The years that have tickets, newest first. */
export function yearsOf(violations: Violation[]) {
  return [...new Set(violations.map((v) => v.issuedOn.slice(0, 4)))].sort().reverse();
}

export function within(violations: Violation[], period: Period | null) {
  if (!period) return violations;
  return violations.filter((v) => v.issuedOn >= period.from && v.issuedOn <= period.to);
}

/** Adds up in cents, because adding dollars with decimals can drift by a cent. */
export function addUp(amounts: number[]) {
  return amounts.reduce((sum, amount) => sum + Math.round(amount * 100), 0) / 100;
}

/** Adds the slashes while someone types: 01042024 becomes 01/04/2024. */
export function typeDate(text: string) {
  // Someone who types 1/4/2024 themselves keeps what they typed.
  if (/^\d{1,2}\/(\d{0,2}(\/\d{0,4})?)?$/.test(text)) return text;
  const digits = text.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}

/** Month/day/year becomes 2024-01-04. Returns null for dates that do not exist, like 02/30/2024. */
export function readDate(text: string) {
  const match = text.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const [month, day, year] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${match[3]}-${match[1].padStart(2, '0')}-${match[2].padStart(2, '0')}`;
}

/** NYC gives 30 days to pay or dispute before it starts adding late fees. */
const DAYS_TO_PAY = 30;

/**
 * Our own calculation, because NYC's records do not list a due date: 30 days after the issue date.
 * For camera tickets NYC counts from the mailed notice, so the real date can be later than this.
 */
export function dueDate(issuedOn: string) {
  const [year, month, day] = issuedOn.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + DAYS_TO_PAY)).toISOString().slice(0, 10);
}

/** Today in the person's own time zone, as month/day/year. */
export function today() {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(now.getMonth() + 1)}/${two(now.getDate())}/${now.getFullYear()}`;
}
