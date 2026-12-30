// A reminder that is not saved yet: what a photo said, or what someone is typing.
import { readDate } from '../period.ts';
import { endOfMonth } from '../reminders.ts';
import type { NewReminder, ReminderKind, Vehicle, VehicleDetails, VehicleReminder } from '../types';
import { targetKey, type Suggestion, type Target } from './match.ts';
import type { Field, Reading } from './read';

export type Draft = {
  id: string;
  /** Address of the small picture, while there is one. */
  preview: string | null;
  kind: ReminderKind | null;
  target: Target | null;
  /** Why this vehicle was suggested. */
  why: string;
  /** The person said that the vehicle is right. */
  confirmed: boolean;
  monthOnly: boolean;
  /** As typed: month/day/year. */
  date: string;
  /** 1 to 12, for a date with only a month. */
  month: number | null;
  year: string;
  company: string;
  effective: string;
  reference: string;
  make: string;
  model: string;
  modelYear: string;
  vinLast4: string;
  /** Details that were hard to read, until the person checks them. */
  unsure: (Field | 'kind')[];
  /** Dates seen in the photo, to choose from. */
  seen: string[];
  note: string;
  editing: boolean;
  /** 0 to 1 while a new photo for this card is being read. */
  progress: number | null;
  error: string;
  saved: boolean;
};

export function emptyDraft(id: string, changes: Partial<Draft> = {}): Draft {
  return {
    id, preview: null, kind: null, target: null, why: '', confirmed: false, monthOnly: false,
    date: '', month: null, year: '', company: '', effective: '', reference: '', make: '', model: '',
    modelYear: '', vinLast4: '', unsure: [], seen: [], note: '', editing: true, progress: null,
    error: '', saved: false, ...changes,
  };
}

/** 2027-06-15 becomes 06/15/2027, the way people type it here. */
export const typed = (date: string) => {
  const [year, month, day] = date.split('-');
  return `${month}/${day}/${year}`;
};

/** Fills in a date, which can be a month such as 2027-09. */
export function withDate(date: string): Pick<Draft, 'monthOnly' | 'date' | 'month' | 'year'> {
  return date.length === 7
    ? { monthOnly: true, date: '', month: Number(date.slice(5)), year: date.slice(0, 4) }
    : { monthOnly: false, date: typed(date), month: null, year: '' };
}

export function draftFromPhoto(
  id: string,
  photo: { preview: string; blurry: boolean },
  reading: Reading & { unreadable: boolean },
  suggestion: Suggestion,
  startedFrom: ReminderKind | null,
): Draft {
  const { fields } = reading;
  const kind = reading.kind ?? startedFrom;
  const value = (field: Field) => fields[field]?.value ?? '';
  const unsure: Draft['unsure'] = (Object.keys(fields) as Field[]).filter((f) => !fields[f]!.sure);
  if (kind && !reading.kindSure) unsure.push('kind');
  const note = reading.unreadable
    ? 'We could not read this photo. Try again closer, in good light, or type the details.'
    : photo.blurry
      ? 'This photo looks blurry, so please check every detail.'
      : '';
  return emptyDraft(id, {
    preview: photo.preview,
    kind,
    ...suggestion,
    ...(fields.expires
      ? withDate(fields.expires.value)
      : { monthOnly: kind === 'inspection' && reading.dates.length === 0 }),
    company: kind === 'insurance' ? value('company') : '',
    effective: fields.effective ? typed(fields.effective.value) : '',
    reference: value('reference'),
    make: value('make'),
    model: value('model'),
    modelYear: value('year'),
    vinLast4: fields.vinLast4?.sure ? fields.vinLast4.value : '',
    unsure,
    seen: fields.expires ? [] : reading.dates,
    note,
    editing: !kind || !fields.expires,
  });
}

export function draftFromReminder(id: string, reminder: VehicleReminder): Draft {
  return emptyDraft(id, {
    kind: reminder.kind,
    target: { id: reminder.vehicleId },
    confirmed: true,
    ...withDate(reminder.monthOnly ? reminder.expiresOn.slice(0, 7) : reminder.expiresOn),
    company: reminder.company,
    effective: reminder.effectiveOn ? typed(reminder.effectiveOn) : '',
    reference: reminder.referenceLast4,
  });
}

/** The date to save, or null while it is missing or not a real one. */
export function expiresOn(draft: Draft) {
  if (!draft.monthOnly) {
    const date = readDate(draft.date);
    return date && date >= '2000-01-01' && date <= '2099-12-31' ? date : null;
  }
  if (!draft.month || !/^20\d{2}$/.test(draft.year)) return null;
  return endOfMonth(`${draft.year}-${String(draft.month).padStart(2, '0')}`);
}

export const plateIsValid = (plate: string, state: string) =>
  /^[A-Z0-9]{2,8}$/.test(plate) && /^[A-Z]{2}$/.test(state);

/** What still has to be done before this can be saved. Empty means that it is ready. */
export function whatIsMissing(draft: Draft, all: Draft[]) {
  if (!draft.kind) return 'Choose what this photo shows.';
  if (!expiresOn(draft)) return 'Add the expiration date.';
  if (draft.unsure.includes('expires')) return 'Please check the expiration date first.';
  if (draft.effective && !readDate(draft.effective)) return 'Write the effective date as month/day/year.';
  if (draft.modelYear && !/^(19|20)\d{2}$/.test(draft.modelYear)) return 'Write the vehicle year with 4 digits.';
  if (!draft.target) return 'Choose the vehicle.';
  if (!draft.confirmed) return 'Confirm the vehicle first.';
  if ('plate' in draft.target && !plateIsValid(draft.target.plate, draft.target.state)) {
    return 'Check the plate and state of the new vehicle.';
  }
  const twin = all.some(
    (d) =>
      d !== draft && !d.saved && d.kind === draft.kind && targetKey(d.target) === targetKey(draft.target),
  );
  if (twin) return 'Two photos are for the same reminder. Remove one of them.';
  return '';
}

/** What to save. Call only when nothing is missing. */
export function toReminder(draft: Draft, vehicleId: string): NewReminder {
  const insurance = draft.kind === 'insurance';
  return {
    vehicleId,
    kind: draft.kind!,
    expiresOn: expiresOn(draft)!,
    monthOnly: draft.monthOnly,
    company: insurance ? draft.company.trim() : '',
    effectiveOn: insurance ? readDate(draft.effective) : null,
    referenceLast4: draft.kind === 'registration' ? '' : draft.reference,
  };
}

/** Only what was not known about the vehicle yet. A photo never replaces what is already saved. */
export function newDetails(draft: Draft, vehicle: Vehicle | undefined): VehicleDetails {
  const details: VehicleDetails = {};
  if (draft.make.trim() && !vehicle?.make) details.make = draft.make.trim();
  if (draft.model.trim() && !vehicle?.model) details.model = draft.model.trim();
  if (draft.modelYear && !vehicle?.year) details.year = Number(draft.modelYear);
  if (draft.vinLast4 && !vehicle?.vinLast4) details.vinLast4 = draft.vinLast4;
  return details;
}
