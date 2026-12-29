// In a browser, the choice is kept in this browser only.
export type ThemeName = 'light' | 'dark';

const KEY = 'autoradar.theme';

/** null means they never chose, so follow the device. */
export function readTheme(): ThemeName | null {
  try {
    const saved = window.localStorage.getItem(KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null; // Some private windows refuse storage.
  }
}

export function saveTheme(name: ThemeName) {
  try {
    window.localStorage.setItem(KEY, name);
  } catch {
    // The choice still holds until the page closes.
  }
}
