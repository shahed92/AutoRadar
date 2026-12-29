// The pretend version, used by the preview. Nothing is sent or saved.
import { sampleVehicles, sampleViolations } from '../data/sample';
import type { Backend } from './types';

export function createSampleBackend(): Backend {
  let vehicles = sampleVehicles;
  let violations = sampleViolations;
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
      tell(false);
    },
    async deleteAccount() {
      vehicles = sampleVehicles;
      violations = sampleViolations;
      tell(false);
    },
    async load() {
      return { vehicles, violations };
    },
    async addVehicle(vehicle) {
      vehicles = [...vehicles, { ...vehicle, id: `v${Date.now()}`, lastCheckedAt: null }];
    },
    async checkViolations() {
      const lastCheckedAt = new Date().toISOString();
      vehicles = vehicles.map((v) => (v.lastCheckedAt ? v : { ...v, lastCheckedAt }));
      return { failed: 0 };
    },
    async removeVehicle(id) {
      vehicles = vehicles.filter((v) => v.id !== id);
      violations = violations.filter((t) => t.vehicleId !== id);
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
