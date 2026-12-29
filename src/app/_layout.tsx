// Wraps every screen. Stack.Protected is the gate: signed-out people can only
// reach the welcome screen, signed-in people can only reach the rest. Anyone can search.
// This gate is for convenience. The real protection is the database rules in supabase/migrations.
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '../components/ui';
import { AppStateProvider, useAppState } from '../state/app-state';

function Screens() {
  const { signedIn } = useAppState();
  if (signedIn === null) return null; // Still checking; usually a blink.
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerTintColor: colors.ink,
        headerStyle: { backgroundColor: colors.surface },
        contentStyle: { backgroundColor: colors.surface },
      }}
    >
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" options={{ title: 'AutoRadar' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="index" options={{ title: 'My vehicles' }} />
        <Stack.Screen name="add-vehicle" options={{ title: 'Add a vehicle' }} />
        <Stack.Screen name="vehicle/[id]" options={{ title: 'Violations' }} />
      </Stack.Protected>
      <Stack.Screen name="search" options={{ title: 'NYC tickets' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppStateProvider>
      <StatusBar style="dark" />
      <Screens />
    </AppStateProvider>
  );
}
