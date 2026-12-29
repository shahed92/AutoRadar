// In a browser, the whole page goes to Google and comes back signed in.
import type { SupabaseClient } from '@supabase/supabase-js';

export async function signInWithGoogle(client: SupabaseClient) {
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    // Back to the login screen, which gives way to the vehicles as soon as they are signed in.
    options: { redirectTo: `${window.location.origin}${process.env.EXPO_BASE_URL ?? ''}/login` },
  });
  if (error) throw error;
}

/**
 * Runs when the page opens. Uses Google's code, if there is one, and takes it out of the address.
 * Answers false if they came back from Google without being signed in.
 */
export async function finishGoogleSignIn(client: SupabaseClient) {
  const address = new URL(window.location.href);
  const code = address.searchParams.get('code');
  const problem = address.searchParams.has('error');
  if (!code && !problem) return true;
  for (const name of ['code', 'error', 'error_code', 'error_description']) {
    address.searchParams.delete(name);
  }
  address.hash = '';
  window.history.replaceState(null, '', address);
  if (!code) return false;
  const { error } = await client.auth.exchangeCodeForSession(code);
  return !error;
}
