// Wraps every screen. Stack.Protected is the gate: signed-out people can only
// reach the login screen, signed-in people can only reach the rest. Anyone can search, and the
// home page shows either the welcome page or the person's vehicles.
// This gate is for convenience. The real protection is the database rules in supabase/migrations.
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, View } from 'react-native';

import { ThemeButton } from '../components/ui';
import { AppStateProvider, useAppState } from '../state/app-state';
import { ThemeProvider, useTheme } from '../theme';

function Screens() {
  const { signedIn } = useAppState();
  const { name, colors } = useTheme();
  if (signedIn === null) return null; // Still checking; usually a blink.
  return (
    <>
      <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerTintColor: colors.ink,
          headerStyle: { backgroundColor: colors.surface },
          headerRight: () => (
            // Phones add this space themselves.
            <View style={Platform.OS === 'web' && { marginRight: 16 }}>
              <ThemeButton />
            </View>
          ),
          contentStyle: { backgroundColor: colors.surface },
        }}
      >
        <Stack.Screen
          name="index"
          options={
            signedIn
              ? { title: 'My vehicles', headerShown: true }
              : { title: 'AutoRadar', headerShown: false }
          }
        />
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="login" options={{ title: 'Sign in' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="add-vehicle" options={{ title: 'Add a vehicle' }} />
          <Stack.Screen name="vehicle/[id]" options={{ title: 'Violations' }} />
        </Stack.Protected>
        <Stack.Screen name="search" options={{ title: 'Check tickets' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AppStateProvider>
        <Screens />
      </AppStateProvider>
    </ThemeProvider>
  );
}
