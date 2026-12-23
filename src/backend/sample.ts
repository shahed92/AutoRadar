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
      vehicles = [...vehicles, { ...vehicle, id: `v${Date.now()}` }];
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
