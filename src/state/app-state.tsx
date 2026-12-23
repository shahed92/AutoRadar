// Shares who is signed in, and their vehicles and violations, with every screen.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { backend } from '../backend';
import { messageFor } from '../backend/types';
import type { Vehicle, Violation } from '../types';

type AppState = {
  /** null while we are still finding out. */
  signedIn: boolean | null;
  vehicles: Vehicle[];
  violations: Violation[];
  loading: boolean;
  loadError: string;
  reload: () => Promise<void>;
  addVehicle: (vehicle: Omit<Vehicle, 'id'>) => Promise<void>;
  removeVehicle: (id: string) => Promise<void>;
  markSeen: (vehicleId: string) => Promise<void>;
};

const AppStateContext = createContext<AppState | null>(null);

const nothing = { vehicles: [] as Vehicle[], violations: [] as Violation[] };

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [data, setData] = useState(nothing);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => backend.watchSignedIn(setSignedIn), []);

  const reload = useCallback(async () => {
    setLoadError('');
    try {
      setData(await backend.load());
    } catch (error) {
      setLoadError(messageFor(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (signedIn) {
      reload();
    } else {
      // Forget the last person's vehicles as soon as they sign out.
      setData(nothing);
      setLoading(true);
    }
  }, [signedIn, reload]);

  const value = useMemo<AppState>(
    () => ({
      signedIn,
      ...data,
      loading,
      loadError,
      reload,
      addVehicle: async (vehicle) => {
        await backend.addVehicle(vehicle);
        await reload();
      },
      removeVehicle: async (id) => {
        await backend.removeVehicle(id);
        await reload();
      },
      markSeen: async (vehicleId) => {
        await backend.markSeen(vehicleId);
        await reload();
      },
    }),
    [signedIn, data, loading, loadError, reload],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const value = useContext(AppStateContext);
  if (!value) throw new Error('useAppState must be used inside AppStateProvider');
  return value;
}
