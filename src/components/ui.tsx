// The small building blocks every screen shares, so the app looks the same throughout.
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { backend } from '../backend';
import { Logo, SunMoon } from './art';
import { brand, themed, useTheme } from '../theme';

export function Screen({ children }: { children: ReactNode }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {children}
    </ScrollView>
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
}: {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void | Promise<void>;
  kind?: 'primary' | 'outline' | 'quiet' | 'danger';
  icon?: ReactNode;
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
      disabled={busy}
      onPress={press}
      style={({ pressed }) => [
        styles.button,
        kind === 'primary' && styles.buttonPrimary,
        kind === 'outline' && styles.buttonOutline,
        (pressed || busy) && { opacity: 0.6 },
      ]}
    >
      {icon}
      <Text
        style={[
          styles.buttonText,
          kind === 'primary' && { color: brand.onYellow },
          kind === 'danger' && { color: colors.alert },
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
  buttonPrimary: { backgroundColor: brand.yellow },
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
