// The reminders in the menu, and how a saved date turns into a status and a schedule.
// The server makes the same choices in supabase/migrations (function vehicle_reminders_due).
import type { IconName } from './components/icons';
import type { ReminderKind, VehicleReminder } from './types';

export const kinds: {
  kind: ReminderKind;
  label: string;
  icon: IconName;
  /** What runs out, for use inside a sentence. */
  noun: string;
}[] = [
  { kind: 'registration', label: 'Registration Renewal', icon: 'document', noun: 'registration' },
  { kind: 'insurance', label: 'Insurance Expiration', icon: 'shield', noun: 'insurance' },
  { kind: 'inspection', label: 'Vehicle Inspection', icon: 'checklist', noun: 'inspection' },
];

export const kindOf = (kind: ReminderKind) => kinds.find((k) => k.kind === kind)!;

/** Days before the date when a reminder can go out. 0 is the day itself. */
export const STEPS = [60, 30, 15, 7, 1, 0];

export type Status = 'missing' | 'active' | 'soon' | 'urgent' | 'expired';

/** Whole days from one year-month-day to another. */
export function daysBetween(from: string, to: string) {
  const at = (date: string) => {
    const [year, month, day] = date.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((at(to) - at(from)) / 86_400_000);
}

export function statusOf(expiresOn: string | undefined, today: string): Status {
  if (!expiresOn) return 'missing';
  const left = daysBetween(today, expiresOn);
  if (left < 0) return 'expired';
  if (left <= 7) return 'urgent';
  return left <= 30 ? 'soon' : 'active';
}

export function timeLeft(expiresOn: string, today: string) {
  const left = daysBetween(today, expiresOn);
  if (left === 0) return 'expires today';
  if (left === 1) return 'expires tomorrow';
  if (left === -1) return 'expired yesterday';
  return left > 0 ? `expires in ${left} days` : `expired ${-left} days ago`;
}

/** The reminder step someone is at now: with 20 days left it is the 30 day one. */
export function currentStep(reminder: VehicleReminder, today: string): number | null {
  if (!reminder.remindersOn) return null;
  const left = Math.max(0, daysBetween(today, reminder.expiresOn));
  const reached = reminder.remindDays.filter((d) => d >= left);
  return reached.length > 0 ? Math.min(...reached) : null;
}

/** Shown in the app until someone presses "Got it", then again at the next step. */
export function needsNotice(reminder: VehicleReminder, today: string) {
  const step = currentStep(reminder, today);
  return step !== null && (reminder.seenStep === null || step < reminder.seenStep);
}

/** The last day of a month: 2027-09 becomes 2027-09-30. */
export function endOfMonth(month: string) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10);
}
