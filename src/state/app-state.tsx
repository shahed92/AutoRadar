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
import { messageFor, type ReminderChanges, type Saved } from '../backend/types';
import { onNotificationOpened } from '../notifications';
import type { NewReminder, NewVehicle, VehicleDetails } from '../types';

type AppState = {
  /** null while we are still finding out. */
  signedIn: boolean | null;
  me: { name: string; email: string } | null;
  vehicles: Saved['vehicles'];
  violations: Saved['violations'];
  reminders: Saved['reminders'];
  loading: boolean;
  loadError: string;
  reload: () => Promise<void>;
  /** True while plates are being compared with NYC's records. */
  checking: boolean;
  checkFailed: boolean;
  checkViolations: () => Promise<void>;
  /** Returns the new vehicle's id. */
  addVehicle: (vehicle: NewVehicle) => Promise<string>;
  /** Saves a confirmed reminder, and anything new the photo said about the vehicle. */
  saveReminder: (reminder: NewReminder, details?: VehicleDetails) => Promise<void>;
  changeReminder: (id: string, changes: ReminderChanges) => Promise<void>;
  removeReminder: (id: string) => Promise<void>;
  removeVehicle: (id: string) => Promise<void>;
  markSeen: (vehicleId: string) => Promise<void>;
};

const AppStateContext = createContext<AppState | null>(null);

const nothing: Saved = { vehicles: [], violations: [], reminders: [] };

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [me, setMe] = useState<AppState['me']>(null);
  const [data, setData] = useState(nothing);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);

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

  const checkViolations = useCallback(async () => {
    setChecking(true);
    setCheckFailed(false);
    try {
      const { failed } = await backend.checkViolations();
      setCheckFailed(failed > 0);
    } catch {
      setCheckFailed(true);
    } finally {
      await reload();
      setChecking(false);
    }
  }, [reload]);

  useEffect(() => {
    if (signedIn) {
      // Show what we saved last time first, then look for anything newer.
      reload().then(checkViolations);
      backend.me().then(setMe, () => {});
    } else {
      // Forget the last person's vehicles as soon as they sign out.
      setData(nothing);
      setMe(null);
      setLoading(true);
      setCheckFailed(false);
    }
  }, [signedIn, reload, checkViolations]);

  // Show the new ticket when someone taps its notification while the app is open.
  useEffect(() => (signedIn ? onNotificationOpened(reload) : undefined), [signedIn, reload]);

  const value = useMemo<AppState>(
    () => ({
      signedIn,
      me,
      ...data,
      loading,
      loadError,
      reload,
      checking,
      checkFailed,
      checkViolations,
      addVehicle: async (vehicle) => {
        const id = await backend.addVehicle(vehicle);
        await reload();
        checkViolations(); // Not awaited: the list can show while NYC answers.
        return id;
      },
      saveReminder: async (reminder, details) => {
        if (details && Object.keys(details).length > 0) {
          await backend.describeVehicle(reminder.vehicleId, details);
        }
        await backend.saveReminder(reminder);
        await reload();
      },
      changeReminder: async (id, changes) => {
        await backend.changeReminder(id, changes);
        await reload();
      },
      removeReminder: async (id) => {
        await backend.removeReminder(id);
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
    [signedIn, me, data, loading, loadError, reload, checking, checkFailed, checkViolations],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const value = useContext(AppStateContext);
  if (!value) throw new Error('useAppState must be used inside AppStateProvider');
  return value;
}
