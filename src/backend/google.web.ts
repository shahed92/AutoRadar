// In a browser, the whole page goes to Google and comes back signed in.
import type { SupabaseClient } from '@supabase/supabase-js';

export async function signInWithGoogle(client: SupabaseClient) {
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    // Back to the welcome screen, which gives way to the vehicles as soon as they are signed in.
    options: { redirectTo: `${window.location.origin}${process.env.EXPO_BASE_URL ?? ''}/login` },
  });
  if (error) throw error;
}

/** Runs when the page opens. Uses Google's code, if there is one, and takes it out of the address. */
export async function finishGoogleSignIn(client: SupabaseClient) {
  const address = new URL(window.location.href);
  const code = address.searchParams.get('code');
  if (!code) return;
  address.searchParams.delete('code');
  window.history.replaceState(null, '', address);
  // If it fails, the person lands on the welcome screen and can try again.
  const { error } = await client.auth.exchangeCodeForSession(code);
  if (error) console.warn('Google sign-in did not finish');
}
