// The small building blocks every screen shares, so the app looks the same throughout.
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { backend } from '../backend';
import { SunMoon } from './art';
import { Logo } from './icons';
import { PageScroll } from './page-scroll';
import type { PageScrollProps } from '../refresh';
import { useAppState } from '../state/app-state';
import { brand, themed, useTheme } from '../theme';

export function Screen({
  children,
  onRefresh,
  keepOpen,
}: { children: ReactNode } & Pick<PageScrollProps, 'onRefresh' | 'keepOpen'>) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { signedIn } = useAppState();
  // Beside the menu, pages line up with their title instead of sitting in the middle.
  const beside = useWindowDimensions().width >= 900 && signedIn;
  return (
    <PageScroll
      onRefresh={onRefresh}
      keepOpen={keepOpen}
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        beside && styles.beside,
        { paddingBottom: insets.bottom + 32 },
      ]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {children}
    </PageScroll>
  );
}

/** A page with nothing on it yet: a large icon, a few words and what to do next. */
export function Blank({
  icon,
  title,
  text,
  children,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  children: ReactNode;
}) {
  const styles = useStyles();
  const wide = useWindowDimensions().width >= 900;
  return (
    <PageScroll style={styles.screen} contentContainerStyle={styles.blank}>
      {icon}
      <Text
        accessibilityRole="header"
        style={[styles.blankTitle, { fontSize: wide ? 44 : 32, marginTop: wide ? 32 : 24 }]}
      >
        {title}
      </Text>
      <Text style={[styles.blankText, { fontSize: wide ? 27 : 20 }]}>{text}</Text>
      <View style={styles.blankAction}>{children}</View>
    </PageScroll>
  );
}

/** A note about the preview. Hidden in the real app. */
export function SampleNote({ children }: { children: string }) {
  const styles = useStyles();
  if (!backend.isSample) return null;
  return <Text style={styles.sampleNote}>{children}</Text>;
}

/** The logo and name at the top of a page. Pressing it goes to the home page. */
export function HomeLink() {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="AutoRadar home"
      onPress={() => router.dismissTo('/')}
      style={styles.homeLink}
    >
      <Logo size={36} />
      <Text style={styles.homeName}>AutoRadar</Text>
    </Pressable>
  );
}

/** Switches between light and dark. Shows what you get when you press it. */
export function ThemeButton() {
  const styles = useStyles();
  const { name, colors, toggle } = useTheme();
  const next = name === 'dark' ? 'light' : 'dark';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Switch to ${next} mode`}
      onPress={toggle}
      style={({ pressed }) => [styles.themeButton, pressed && { opacity: 0.6 }]}
    >
      <SunMoon showing={next === 'light' ? 'sun' : 'moon'} color={colors.ink} />
    </Pressable>
  );
}

export function Button({
  label,
  accessibilityLabel,
  onPress,
  kind = 'primary',
  icon,
  big,
  disabled = false,
}: {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void | Promise<void>;
  kind?: 'primary' | 'outline' | 'quiet' | 'danger';
  icon?: ReactNode;
  /** For the one main action on an otherwise empty page. */
  big?: boolean;
  disabled?: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  // Ignore extra taps while the first one is still being handled.
  const [busy, setBusy] = useState(false);
  async function press() {
    setBusy(true);
    try {
      await onPress();
    } finally {
      setBusy(false);
    }
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      aria-busy={busy}
      disabled={busy || disabled}
      onPress={press}
      style={({ pressed }) => [
        styles.button,
        kind === 'primary' && styles.buttonPrimary,
        kind === 'outline' && styles.buttonOutline,
        big && styles.buttonBig,
        (pressed || busy || disabled) && { opacity: disabled ? 0.45 : 0.6 },
      ]}
    >
      {icon}
      <Text
        style={[
          styles.buttonText,
          kind === 'primary' && { color: brand.onYellow },
          kind === 'danger' && { color: colors.alert },
          big && { fontSize: 27 },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Field({
  label,
  error,
  ...input
}: TextInputProps & { label: string; error?: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.placeholder}
        style={[styles.input, error ? { borderColor: colors.alert } : null]}
        {...input}
      />
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

export function ErrorText({ children }: { children?: string }) {
  const styles = useStyles();
  if (!children) return null;
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {children}
    </Text>
  );
}

export function Plate({ plate, state }: { plate: string; state: string }) {
  const styles = useStyles();
  return (
    <View style={styles.plate} accessible accessibilityLabel={`${state} plate ${plate}`}>
      <Text style={styles.plateState}>{state}</Text>
      <Text style={styles.plateNumber}>{plate}</Text>
    </View>
  );
}

const useStyles = themed((colors) => ({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', padding: 20, gap: 20 },
  beside: { alignSelf: 'flex-start', maxWidth: 836, paddingHorizontal: 38, paddingTop: 4 },
  blank: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    paddingBottom: 110,
  },
  blankTitle: { fontWeight: '700', textAlign: 'center', color: colors.ink },
  blankText: { fontWeight: '400', marginTop: 8, textAlign: 'center', color: colors.muted },
  blankAction: { marginTop: 32, minWidth: 253, gap: 16 },
  sampleNote: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  themeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.field,
  },
  homeLink: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  homeName: { fontSize: 23, fontWeight: '800', letterSpacing: -0.5, color: colors.ink },
  button: {
    flexDirection: 'row',
    gap: 10,
    minHeight: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  buttonPrimary: { backgroundColor: colors.yellow },
  buttonBig: { minHeight: 60, borderRadius: 12 },
  buttonOutline: { borderWidth: 1, borderColor: colors.border },
  buttonText: { fontSize: 18, fontWeight: '700', color: colors.ink },
  label: { fontSize: 15, fontWeight: '600', color: colors.ink },
  input: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    fontSize: 17,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  error: { color: colors.alert, fontSize: 15 },
  plate: {
    alignSelf: 'flex-start',
    minWidth: 156,
    borderWidth: 2,
    borderColor: colors.plate,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 5,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  plateState: { color: colors.plate, fontSize: 13, fontWeight: '700' },
  plateNumber: { color: colors.plate, fontSize: 25, fontWeight: '800', letterSpacing: 2 },
}));
