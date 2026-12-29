// On a phone, the choice is kept next to the login in the phone's own storage.
import * as SecureStore from 'expo-secure-store';

export type ThemeName = 'light' | 'dark';

const KEY = 'autoradar.theme';

/** null means they never chose, so follow the device. */
export function readTheme(): ThemeName | null {
  try {
    const saved = SecureStore.getItem(KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

export function saveTheme(name: ThemeName) {
  // If it cannot be saved, the choice still holds until the app closes.
  SecureStore.setItemAsync(KEY, name).catch(() => {});
}
