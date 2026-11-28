import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawSupabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const rawSupabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const PASSWORD_RESET_REDIRECT_URL =
  'https://akhil-francis-portfolio.vercel.app';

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

interface InitialRecoveryInfo {
  isRecoveryUrl: boolean;
  errorMessage: string | null;
}

function inspectInitialRecoveryUrl(): InitialRecoveryInfo {
  if (typeof window === 'undefined') {
    return { isRecoveryUrl: false, errorMessage: null };
  }

  const hashRaw = window.location.hash.replace(/^#/, '');
  const searchRaw = window.location.search.replace(/^\?/, '');

  const hashParams = new URLSearchParams(hashRaw);
  const searchParams = new URLSearchParams(searchRaw);

  const hashType = hashParams.get('type')?.toLowerCase();
  const searchType = searchParams.get('type')?.toLowerCase();
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();

  const isRecoveryPath = path === '/reset-password' || hashRaw.toLowerCase() === 'reset-password';
  const hasRecoveryType = hashType === 'recovery' || searchType === 'recovery';

  const errDesc =
    hashParams.get('error_description') ||
    searchParams.get('error_description') ||
    hashParams.get('error') ||
    searchParams.get('error');

  return {
    isRecoveryUrl: Boolean(hasRecoveryType || isRecoveryPath),
    errorMessage: errDesc ? decodeURIComponent(errDesc.replace(/\+/g, ' ')) : null,
  };
}

export const initialRecoveryInfo = inspectInitialRecoveryUrl();

const hasUrl = Boolean(rawSupabaseUrl);
const validUrl = isValidSupabaseHttpUrl(rawSupabaseUrl);
const hasValidKey = isUsableAnonKey(rawSupabaseAnonKey);

let client: SupabaseClient | null = null;
let configError: string | null = null;
let earlyPasswordRecoveryDetected = initialRecoveryInfo.isRecoveryUrl;

if (validUrl && hasValidKey) {
  try {
    client = createClient(rawSupabaseUrl, rawSupabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });

    // Capture PASSWORD_RECOVERY even if fired immediately during URL parsing before React mounts
    client.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        earlyPasswordRecoveryDetected = true;
      }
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

export function getEarlyRecoveryDetected(): boolean {
  return earlyPasswordRecoveryDetected;
}

export function resetEarlyRecoveryDetected(): void {
  earlyPasswordRecoveryDetected = false;
}

export const supabase = client;
export const isSupabaseConfigured = Boolean(client);
export const supabaseConfigError = configError;
export const supabaseEnvStatus = {
  urlPresent: hasUrl,
  urlValid: validUrl,
  anonKeyValid: hasValidKey,
};
