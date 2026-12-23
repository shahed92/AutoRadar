// What the screens need from "behind the scenes". Two versions exist:
// sample.ts pretends, and supabase.ts is the real one.
import type { LoginMethod, NewVehicle, Vehicle, Violation } from '../types';

export type Backend = {
  isSample: boolean;
  /** Calls back with the current answer, then again whenever it changes. Returns a stop function. */
  watchSignedIn: (onChange: (signedIn: boolean) => void) => () => void;
  sendCode: (method: LoginMethod, contact: string) => Promise<void>;
  checkCode: (method: LoginMethod, contact: string, code: string) => Promise<void>;
  signOut: () => Promise<void>;
  load: () => Promise<{ vehicles: Vehicle[]; violations: Violation[] }>;
  addVehicle: (vehicle: NewVehicle) => Promise<void>;
  /** Compares vehicles with NYC's records. Says how many could not be checked. */
  checkViolations: () => Promise<{ failed: number }>;
  removeVehicle: (id: string) => Promise<void>;
  markSeen: (vehicleId: string) => Promise<void>;
};

/** An error whose message is written for the person using the app. */
export class FriendlyError extends Error {}

export function messageFor(error: unknown) {
  return error instanceof FriendlyError
    ? error.message
    : 'Something went wrong. Check your connection and try again.';
}
