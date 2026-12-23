// Uses the real backend when the project's address and publishable key are set
// (see .env.example), and the pretend one otherwise.
import { createSampleBackend } from './sample';
import { createSupabaseBackend } from './supabase';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const backend = url && key ? createSupabaseBackend(url, key) : createSampleBackend();
