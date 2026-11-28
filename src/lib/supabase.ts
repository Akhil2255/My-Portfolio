import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawSupabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const rawSupabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

function isValidSupabaseHttpUrl(value: string): boolean {
  if (!value || value.startsWith('MY_') || value.includes('your-project')) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

function isUsableAnonKey(value: string): boolean {
  return Boolean(
    value && !value.startsWith('MY_') && !value.includes('your-anon-key')
  );
}

const hasUrl = Boolean(rawSupabaseUrl);
const validUrl = isValidSupabaseHttpUrl(rawSupabaseUrl);
const hasValidKey = isUsableAnonKey(rawSupabaseAnonKey);

let client: SupabaseClient | null = null;
let configError: string | null = null;

if (validUrl && hasValidKey) {
  try {
    client = createClient(rawSupabaseUrl, rawSupabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    client = null;
    configError =
      err instanceof Error ? err.message : 'Unable to initialize Supabase client.';
  }
} else if (hasUrl && !validUrl) {
  configError =
    'VITE_SUPABASE_URL is set, but it is not a valid https:// Supabase project URL (example: https://abcxyz.supabase.co).';
} else if (rawSupabaseAnonKey && !hasValidKey) {
  configError =
    'VITE_SUPABASE_ANON_KEY appears to be a placeholder value. Replace it with your Supabase project anon public key.';
} else if (hasUrl && !hasValidKey) {
  configError = 'VITE_SUPABASE_ANON_KEY is missing.';
} else if (!hasUrl && hasValidKey) {
  configError = 'VITE_SUPABASE_URL is missing.';
}

export const supabase = client;
export const isSupabaseConfigured = Boolean(client);
export const supabaseConfigError = configError;
export const supabaseEnvStatus = {
  urlPresent: hasUrl,
  urlValid: validUrl,
  anonKeyValid: hasValidKey,
};
