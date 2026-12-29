// On a phone, Google opens in a secure browser window on top of the app, then closes itself.
import type { SupabaseClient } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

export async function signInWithGoogle(client: SupabaseClient) {
  const redirectTo = Linking.createURL('/');
  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return; // They closed the window, which is fine.
  const code = Linking.parse(result.url).queryParams?.code;
  if (typeof code !== 'string') throw new Error('Google sign-in did not finish');
  const { error: codeError } = await client.auth.exchangeCodeForSession(code);
  if (codeError) throw codeError;
}

/** Only browsers need this. On a phone, signInWithGoogle does the whole job. */
export async function finishGoogleSignIn(_client: SupabaseClient) {
  return true;
}
