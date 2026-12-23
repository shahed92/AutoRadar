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
    async sendCode() {},
    async checkCode() {
      tell(true);
    },
    async signOut() {
      vehicles = sampleVehicles;
      violations = sampleViolations;
      tell(false);
    },
    async load() {
      return { vehicles, violations };
    },
    async addVehicle(vehicle) {
      vehicles = [...vehicles, { ...vehicle, id: `v${Date.now()}`, lastCheckedAt: null, paidTotal: 0, paidCount: 0 }];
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
    async markSeen(vehicleId) {
      violations = violations.map((t) => (t.vehicleId === vehicleId ? { ...t, isNew: false } : t));
    },
  };
}
