// What the screens need from "behind the scenes". Two versions exist:
// sample.ts pretends, and supabase.ts is the real one.
import type { Found, Search } from '../search';
import type {
  LoginMethod,
  NewReminder,
  NewVehicle,
  Vehicle,
  VehicleDetails,
  VehicleReminder,
  Violation,
} from '../types';

/** What a browser hands out so that notifications can reach it. */
export type PushDevice = { endpoint: string; p256dh: string; auth: string };

export type Saved = {
  vehicles: Vehicle[];
  violations: Violation[];
  reminders: VehicleReminder[];
};

export type ReminderChanges = Partial<
  Pick<VehicleReminder, 'remindersOn' | 'remindDays' | 'seenStep'>
>;

export type Backend = {
  isSample: boolean;
  /** Calls back with the current answer, then again whenever it changes. Returns a stop function. */
  watchSignedIn: (onChange: (signedIn: boolean) => void) => () => void;
  /** Who is signed in, for their initials and the account page. */
  me: () => Promise<{ name: string; email: string }>;
  /** robotAnswer comes from the robot check, once that is set up. */
  sendCode: (method: LoginMethod, contact: string, robotAnswer?: string) => Promise<void>;
  checkCode: (method: LoginMethod, contact: string, code: string) => Promise<void>;
  /** Whether Google sign-in has been set up in Supabase yet. */
  googleReady: () => Promise<boolean>;
  /** True once, if they just came back from Google without being signed in. */
  googleFailed: () => Promise<boolean>;
  signInWithGoogle: () => Promise<void>;
  /** Looks in NYC's public records. Works without signing in. */
  search: (search: Search) => Promise<Found[]>;
  signOut: () => Promise<void>;
  /** Erases the account and everything saved with it, for good. */
  deleteAccount: () => Promise<void>;
  load: () => Promise<Saved>;
  /** Returns the new vehicle's id. */
  addVehicle: (vehicle: NewVehicle) => Promise<string>;
  describeVehicle: (id: string, details: VehicleDetails) => Promise<void>;
  /** Replaces the vehicle's earlier reminder of the same kind. */
  saveReminder: (reminder: NewReminder) => Promise<void>;
  changeReminder: (id: string, changes: ReminderChanges) => Promise<void>;
  removeReminder: (id: string) => Promise<void>;
  /** Compares vehicles with NYC's records. Says how many could not be checked. */
  checkViolations: () => Promise<{ failed: number }>;
  removeVehicle: (id: string) => Promise<void>;
  markSeen: (vehicleId: string) => Promise<void>;
  /** The public key a browser needs before it accepts notifications from us. */
  pushKey: () => Promise<string>;
  saveDevice: (device: PushDevice) => Promise<void>;
  removeDevice: (endpoint: string) => Promise<void>;
  /** Sends a test notification. Says whether it was accepted. */
  testDevice: (endpoint: string) => Promise<boolean>;
};

/** An error whose message is written for the person using the app. */
export class FriendlyError extends Error {}

export function messageFor(error: unknown) {
  return error instanceof FriendlyError
    ? error.message
    : 'Something went wrong. Check your connection and try again.';
}
