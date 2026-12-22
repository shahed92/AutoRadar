// Holds who is signed in and their vehicles, and shares it with every screen.
// In step 1 this lives only in memory: closing the app clears it.
// Supabase will replace the inside of this file; the screens should not need to change much.
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { sampleVehicles, sampleViolations } from '../data/sample';
import type { Vehicle, Violation } from '../types';

type AppState = {
  signedIn: boolean;
  signIn: () => void;
  signOut: () => void;
  vehicles: Vehicle[];
  violations: Violation[];
  addVehicle: (vehicle: Omit<Vehicle, 'id'>) => void;
  removeVehicle: (id: string) => void;
  markSeen: (vehicleId: string) => void;
};

const AppStateContext = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(false);
  const [vehicles, setVehicles] = useState(sampleVehicles);
  const [violations, setViolations] = useState(sampleViolations);

  const value = useMemo<AppState>(
    () => ({
      signedIn,
      signIn: () => setSignedIn(true),
      signOut: () => {
        setSignedIn(false);
        setVehicles(sampleVehicles);
        setViolations(sampleViolations);
      },
      vehicles,
      violations,
      addVehicle: (vehicle) =>
        setVehicles((current) => [...current, { ...vehicle, id: `v${Date.now()}` }]),
      removeVehicle: (id) => {
        setVehicles((current) => current.filter((v) => v.id !== id));
        setViolations((current) => current.filter((t) => t.vehicleId !== id));
      },
      markSeen: (vehicleId) =>
        setViolations((current) =>
          current.map((t) => (t.vehicleId === vehicleId ? { ...t, isNew: false } : t)),
        ),
    }),
    [signedIn, vehicles, violations],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const value = useContext(AppStateContext);
  if (!value) throw new Error('useAppState must be used inside AppStateProvider');
  return value;
}
