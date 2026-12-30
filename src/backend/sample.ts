// The pretend version, used by the preview. Nothing is sent or saved.
import { sampleReminders, sampleVehicles, sampleViolations } from '../data/sample';
import { STEPS } from '../reminders';
import type { NewReminder } from '../types';
import type { Backend } from './types';

export function createSampleBackend(): Backend {
  let vehicles = sampleVehicles;
  let violations = sampleViolations;
  let reminders = sampleReminders;
  let tell: (signedIn: boolean) => void = () => {};

  return {
    isSample: true,
    watchSignedIn(onChange) {
      tell = onChange;
      onChange(false);
      return () => {
        tell = () => {};
      };
    },
    async me() {
      return { name: 'Sample Customer', email: 'sample@example.com' };
    },
    async sendCode() {},
    async checkCode() {
      tell(true);
    },
    async googleReady() {
      return true;
    },
    async googleFailed() {
      return false;
    },
    async signInWithGoogle() {
      tell(true);
    },
    async search({ kind, value }) {
      return sampleVehicles
        .map(({ id, plate, state }) => ({
          plate,
          state,
          tickets: sampleViolations.filter(
            (t) => t.vehicleId === id && (kind === 'plate' ? plate === value : t.ticketNumber === value),
          ),
        }))
        .filter((vehicle) => vehicle.tickets.length > 0);
    },
    async signOut() {
      vehicles = sampleVehicles;
      violations = sampleViolations;
      reminders = sampleReminders;
      tell(false);
    },
    async deleteAccount() {
      vehicles = sampleVehicles;
      violations = sampleViolations;
      reminders = sampleReminders;
      tell(false);
    },
    async load() {
      return { vehicles, violations, reminders };
    },
    async addVehicle(vehicle) {
      const id = `v${Date.now()}`;
      const details = { make: '', model: '', year: null, vinLast4: '' };
      vehicles = [...vehicles, { ...vehicle, ...details, id, lastCheckedAt: null }];
      return id;
    },
    async describeVehicle(id, details) {
      vehicles = vehicles.map((v) => (v.id === id ? { ...v, ...details } : v));
    },
    async saveReminder(reminder) {
      const same = (r: NewReminder) =>
        r.vehicleId === reminder.vehicleId && r.kind === reminder.kind;
      const old = reminders.find(same);
      const settings = old ?? {
        id: `r${Date.now()}${reminder.kind}`,
        remindersOn: true,
        remindDays: STEPS,
        seenStep: null,
      };
      const seenStep = old?.expiresOn === reminder.expiresOn ? old.seenStep : null;
      reminders = [...reminders.filter((r) => !same(r)), { ...settings, ...reminder, seenStep }];
    },
    async changeReminder(id, changes) {
      reminders = reminders.map((r) => (r.id === id ? { ...r, ...changes } : r));
    },
    async removeReminder(id) {
      reminders = reminders.filter((r) => r.id !== id);
    },
    async checkViolations() {
      const lastCheckedAt = new Date().toISOString();
      vehicles = vehicles.map((v) => (v.lastCheckedAt ? v : { ...v, lastCheckedAt }));
      return { failed: 0 };
    },
    async removeVehicle(id) {
      vehicles = vehicles.filter((v) => v.id !== id);
      violations = violations.filter((t) => t.vehicleId !== id);
      reminders = reminders.filter((r) => r.vehicleId !== id);
    },
    // The preview never offers notifications.
    async pushKey() {
      return '';
    },
    async saveDevice() {},
    async removeDevice() {},
    async testDevice() {
      return false;
    },
    async markSeen(vehicleId) {
      violations = violations.map((t) => (t.vehicleId === vehicleId ? { ...t, isNew: false } : t));
    },
  };
}
