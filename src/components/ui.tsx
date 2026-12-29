// The small building blocks every screen shares, so the app looks the same throughout.
import { useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { backend } from '../backend';

export const colors = {
  ink: '#17171a',
  muted: '#5f6068',
  line: '#dcdde2',
  surface: '#ffffff',
  field: '#f3f3f5',
  plate: '#1c3f94',
  alert: '#c4122f',
  alertSoft: '#fdecef',
  paid: '#1d6b45',
};

export function Screen({ children }: { children: ReactNode }) {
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
  if (!backend.isSample) return null;
  return <Text style={styles.sampleNote}>{children}</Text>;
}

export function Button({
  label,
  onPress,
  kind = 'primary',
}: {
  label: string;
  onPress: () => void | Promise<void>;
  kind?: 'primary' | 'outline' | 'quiet' | 'danger';
}) {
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
      <Text
        style={[
          styles.buttonText,
          kind === 'primary' && { color: '#ffffff' },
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
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#74757d"
        style={[styles.input, error ? { borderColor: colors.alert } : null]}
        {...input}
      />
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

export function ErrorText({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {children}
    </Text>
  );
}

export function Plate({ plate, state }: { plate: string; state: string }) {
  return (
    <View style={styles.plate} accessible accessibilityLabel={`${state} plate ${plate}`}>
      <Text style={styles.plateState}>{state}</Text>
      <Text style={styles.plateNumber}>{plate}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', padding: 20, gap: 20 },
  sampleNote: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  button: {
    minHeight: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  buttonPrimary: { backgroundColor: colors.ink },
  buttonOutline: { borderWidth: 1, borderColor: '#8a8b94' },
  buttonText: { fontSize: 17, fontWeight: '600', color: colors.ink },
  label: { fontSize: 15, fontWeight: '600', color: colors.ink },
  input: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#8a8b94',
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
});
