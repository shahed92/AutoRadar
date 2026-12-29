// Wraps every screen. Stack.Protected is the gate: signed-out people can only
// reach the login screen, signed-in people can only reach the rest. Anyone can search, and the
// home page shows either the welcome page or the person's vehicles.
// This gate is for convenience. The real protection is the database rules in supabase/migrations.
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, View } from 'react-native';

import { HomeLink, ThemeButton } from '../components/ui';
import { AppStateProvider, useAppState } from '../state/app-state';
import { fontFor, fonts, ThemeProvider, useTheme } from '../theme';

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
          headerTitleStyle: fontFor('700'),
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
          <Stack.Screen
            name="login"
            options={{
              title: 'Sign in',
              headerTitle: () => <HomeLink />,
              headerStyle: { backgroundColor: colors.backdrop },
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="account" options={{ title: 'Account and privacy' }} />
          <Stack.Screen name="add-vehicle" options={{ title: 'Add a vehicle' }} />
          <Stack.Screen name="vehicle/[id]" options={{ title: 'Violations' }} />
        </Stack.Protected>
        <Stack.Screen
          name="privacy"
          options={{ title: 'Privacy', headerTitle: () => <HomeLink /> }}
        />
        <Stack.Screen
          name="search"
          options={{ title: 'Check tickets', headerTitle: () => <HomeLink /> }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [ready, problem] = useFonts(fonts);
  if (!ready && !problem) return null; // If the lettering cannot load, the device's own is used.
  return (
    <ThemeProvider>
      <AppStateProvider>
        <Screens />
      </AppStateProvider>
    </ThemeProvider>
  );
}
