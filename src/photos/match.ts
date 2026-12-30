// Works out which vehicle each photo probably belongs to. These are suggestions only: the person
// confirms the vehicle before anything is saved.
import type { Vehicle } from '../types';
import type { Reading } from './read';

export type Target = { id: string } | { plate: string; state: string };
export type Suggestion = {
  target: Target | null;
  /** Why it was suggested, in words for the person. */
  why: string;
};

export const targetKey = (target: Target | null) =>
  !target ? '' : 'id' in target ? target.id : `new ${target.state} ${target.plate}`;

function matchOne({ fields }: Reading, vehicles: Vehicle[]): Suggestion {
  const { plate, state, vinLast4, make, year } = fields;
  if (plate) {
    const same = vehicles.filter((v) => v.plate === plate.value);
    const exact = same.find((v) => v.state === state?.value);
    if (exact) return { target: { id: exact.id }, why: 'The plate and state match.' };
    // The state on a document can be the insurer's or an old address, so only a clear one counts.
    if (same.length === 1 && !state?.sure) {
      return { target: { id: same[0].id }, why: 'The plate matches.' };
    }
  }
  const byVin = vinLast4?.sure ? vehicles.filter((v) => v.vinLast4 === vinLast4.value) : [];
  if (byVin.length === 1 && !plate) return { target: { id: byVin[0].id }, why: 'The VIN matches.' };
  if (plate) {
    return {
      target: { plate: plate.value, state: state?.value ?? '' },
      why: 'This plate is not on your list yet.',
    };
  }
  const alike = vehicles.filter(
    (v) => make && year && v.make === make.value && String(v.year) === year.value,
  );
  if (alike.length === 1 && !vinLast4) {
    return { target: { id: alike[0].id }, why: 'The make and year match.' };
  }
  return { target: null, why: '' };
}

/** One suggestion for each photo, in the same order. */
export function matchVehicles(readings: Reading[], vehicles: Vehicle[], chosenId?: string): Suggestion[] {
  const found = readings.map((reading) => matchOne(reading, vehicles));
  const vins = readings.map((r) => r.fields.vinLast4?.value);

  // An insurance card often has a VIN but no plate. A registration in the same set can have both.
  const linked = found.map((suggestion, i) => {
    if (suggestion.target || !vins[i]) return suggestion;
    const other = found.findIndex((f, j) => f.target && vins[j] === vins[i]);
    return other < 0
      ? suggestion
      : { target: found[other].target, why: 'The VIN matches another photo.' };
  });

  const targets = new Map(linked.filter((s) => s.target).map((s) => [targetKey(s.target), s.target]));
  const only = targets.size === 1 ? [...targets.values()][0] : null;
  return linked.map((suggestion, i) => {
    if (suggestion.target) return suggestion;
    if (chosenId) return { target: { id: chosenId }, why: 'You started from this vehicle.' };
    // A different VIN means a different vehicle, so that photo stays on its own.
    const differs = vins[i] && linked.some((s, j) => s.target && vins[j] && vins[j] !== vins[i]);
    if (only && !differs) {
      return { target: only, why: 'Some photos show no plate, so please check they belong together.' };
    }
    return { target: null, why: 'We could not tell which vehicle this is.' };
  });
}
