// Light and dark colors, and which one is showing. Everyone starts with light. After someone
// presses the sun or moon button, it remembers their choice on this device.
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { Figtree_800ExtraBold } from '@expo-google-fonts/figtree/800ExtraBold';
import { Figtree_900Black } from '@expo-google-fonts/figtree/900Black';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Appearance,
  Platform,
  StyleSheet,
  type ImageStyle,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { readTheme, saveTheme, type ThemeName } from './theme-storage';

const light = {
  ink: '#17171a',
  muted: '#5f6068',
  line: '#cfd0d6',
  border: '#8a8b94',
  surface: '#ffffff',
  card: '#ffffff',
  backdrop: '#fff3d4',
  raised: '#ffffff',
  field: '#f3f3f5',
  placeholder: '#74757d',
  plate: '#1c3f94',
  alert: '#c4122f',
  alertSoft: '#fdecef',
  paid: '#1d6b45',
  // Yellow from each design, and a version of it that is readable as text.
  yellow: '#ffbf00',
  accent: '#6b4b00',
  active: '#ffe9a3',
  side: '#fffaf0',
  sideLine: '#eadfc4',
};

export type Colors = typeof light;

const dark: Colors = {
  ink: '#f5f5f6',
  muted: '#b4b5bd',
  line: '#34353b',
  border: '#8a8b94',
  surface: '#0f1012',
  card: '#1c1d1e',
  backdrop: '#0b0b0d',
  raised: '#26262b',
  field: '#26262b',
  placeholder: '#9a9ba4',
  plate: '#a9c0ff',
  alert: '#ff8493',
  alertSoft: '#4a1822',
  paid: '#74d6a4',
  yellow: '#fdd203',
  accent: '#fdd203',
  active: '#483f1a',
  side: '#1c1d1e',
  sideLine: '#48494c',
};

/** These look the same in both. Text on yellow is always dark, and text on red always white. */
export const brand = { onYellow: '#17171a', red: '#c4122f', onRed: '#ffffff' };

type Theme = { name: ThemeName; colors: Colors; toggle: () => void };

const ThemeContext = createContext<Theme>({ name: 'light', colors: light, toggle: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [chosen, setChosen] = useState(readTheme);
  const name = chosen ?? 'light';

  useEffect(() => {
    if (Platform.OS === 'web') {
      // Colors the page behind the app, and the browser's own parts such as scroll bars.
      document.documentElement.style.colorScheme = name;
      document.body.style.backgroundColor = (name === 'dark' ? dark : light).surface;
    } else {
      // Phones color the keyboard and pop-ups to match.
      Appearance.setColorScheme(name);
    }
  }, [name]);

  const theme = useMemo<Theme>(
    () => ({
      name,
      colors: name === 'dark' ? dark : light,
      toggle: () => {
        const next = name === 'dark' ? 'light' : 'dark';
        setChosen(next);
        saveTheme(next);
      },
    }),
    [name],
  );
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

// The app's lettering. Each thickness is its own font file, so a style's fontWeight picks the file.
export const fonts = {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
  Figtree_800ExtraBold,
  Figtree_900Black,
};

export function fontFor(weight: TextStyle['fontWeight'] = '400'): TextStyle {
  const files: Record<string, keyof typeof fonts> = {
    '500': 'Figtree_500Medium',
    '600': 'Figtree_600SemiBold',
    '700': 'Figtree_700Bold',
    '800': 'Figtree_800ExtraBold',
    '900': 'Figtree_900Black',
  };
  return { fontFamily: files[String(weight)] ?? 'Figtree_400Regular', fontWeight: 'normal' };
}

function withFonts<T extends NamedStyles<T>>(styles: T): T {
  for (const style of Object.values(styles) as TextStyle[]) {
    if (style.fontSize || style.fontWeight) Object.assign(style, fontFor(style.fontWeight));
  }
  return styles;
}

type NamedStyles<T> = { [Name in keyof T]: ViewStyle | TextStyle | ImageStyle };

/** Makes a light and a dark version of some styles, and a hook that picks the one showing. */
export function themed<T extends NamedStyles<T>>(make: (colors: Colors) => T & NamedStyles<T>) {
  const styles = {
    light: StyleSheet.create(withFonts(make(light))),
    dark: StyleSheet.create(withFonts(make(dark))),
  };
  return () => styles[useTheme().name];
}
