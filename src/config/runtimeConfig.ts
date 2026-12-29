/**
 * Runtime environment configuration separating Demo Mode from Production Mode.
 * - Defaults strictly to "demo" when VITE_APP_MODE is omitted or empty.
 * - In Demo Mode, requires ZERO external credentials (Supabase, Resend, Turnstile)
 *   and keeps all external integrations disabled.
 * - In Production Mode, validates ONLY variables needed for enabled features and
 *   blocks any accidental exposure of server-only secrets via VITE_* client vars.
 */

export type KynexaAppMode = 'demo' | 'production';

export interface KynexaEnabledFeatures {
  readonly supabasePersistence: boolean;
  readonly publicApplicationIntake: boolean;
  readonly turnstileCaptcha: boolean;
  readonly emailNotifications: boolean;
}

export interface KynexaRuntimeConfig {
  mode: KynexaAppMode;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  turnstileSiteKey?: string;
  features: KynexaEnabledFeatures;
}

const FORBIDDEN_CLIENT_SECRET_VARS = [
  'VITE_SUPABASE_SERVICE_ROLE_KEY',
  'VITE_RESEND_API_KEY',
  'VITE_TURNSTILE_SECRET_KEY',
  'VITE_SERVICE_ROLE_KEY',
] as const;

const PLACEHOLDER_TOKENS = [
  'YOUR_',
  'MY_',
  'PLACEHOLDER',
  'CHANGEME',
  'DUMMY',
  'FAKE_',
  'EXAMPLE_',
] as const;

const isConfiguredValue = (value: string | undefined): value is string => {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const upper = trimmed.toUpperCase();
  return !PLACEHOLDER_TOKENS.some((token) => upper.includes(token));
};

const isValidHttpsUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
};

/**
 * Rejects accidental exposure of Supabase service_role or secret keys in client env vars.
 */
export const looksLikeSecretServerKey = (value: string | undefined): boolean => {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('sb_secret_')) return true;
  if (trimmed.toLowerCase().includes('service_role')) return true;
  const parts = trimmed.split('.');
  if (parts.length === 3 && typeof atob === 'function') {
    try {
      const payloadJson = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
      const payload = JSON.parse(payloadJson) as {role?: string};
      if (payload.role === 'service_role') return true;
    } catch {
      // Non-JWT or malformed token; ignore decoding error.
    }
  }
  return false;
};

const readDefaultClientEnv = (): Record<string, string | undefined> => {
  if (
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as {env?: Record<string, string | undefined>}).env
  ) {
    return (import.meta as unknown as {env: Record<string, string | undefined>}).env;
  }
  return {};
};

const parseBooleanFlag = (value: string | undefined): boolean =>
  typeof value === 'string' && value.trim().toLowerCase() === 'true';

export const resolveRuntimeConfig = (
  envSource?: Record<string, string | undefined>
): KynexaRuntimeConfig => {
  const metaEnv = envSource || readDefaultClientEnv();

  // Always block accidental exposure of server-only secrets via VITE_* client variables
  for (const forbiddenVar of FORBIDDEN_CLIENT_SECRET_VARS) {
    if (metaEnv[forbiddenVar] && metaEnv[forbiddenVar]!.trim().length > 0) {
      throw new Error(
        `Security violation: ${forbiddenVar} is a server-only credential and must NEVER be exposed to the Vite client bundle.`
      );
    }
  }

  const rawModeValue =
    typeof metaEnv.VITE_APP_MODE === 'string'
      ? metaEnv.VITE_APP_MODE.trim().toLowerCase()
      : '';
  const rawMode = rawModeValue || 'demo';

  if (rawMode !== 'demo' && rawMode !== 'production') {
    throw new Error(
      `Invalid VITE_APP_MODE "${rawMode}". Expected "demo" or "production".`
    );
  }

  const mode: KynexaAppMode = rawMode;
  const supabaseAnonKey = metaEnv.VITE_SUPABASE_ANON_KEY;

  if (looksLikeSecretServerKey(supabaseAnonKey)) {
    throw new Error(
      'Security violation: VITE_SUPABASE_ANON_KEY must NEVER contain a Supabase service_role or sb_secret_ key.'
    );
  }

  // Demo Mode: zero external credentials required; all external services disabled
  if (mode === 'demo') {
    return {
      mode: 'demo',
      supabaseUrl: undefined,
      supabaseAnonKey: undefined,
      turnstileSiteKey: undefined,
      features: {
        supabasePersistence: false,
        publicApplicationIntake: false,
        turnstileCaptcha: false,
        emailNotifications: false,
      },
    };
  }

  // Production Mode: strictly validate ONLY variables needed by enabled features
  const supabaseUrl = metaEnv.VITE_SUPABASE_URL;
  const turnstileSiteKey = metaEnv.VITE_TURNSTILE_SITE_KEY;
  const publicApplicationIntake = parseBooleanFlag(
    metaEnv.VITE_ENABLE_PUBLIC_APPLICATIONS
  );
  const turnstileCaptcha = parseBooleanFlag(metaEnv.VITE_ENABLE_TURNSTILE);
  const emailNotifications = parseBooleanFlag(
    metaEnv.VITE_ENABLE_EMAIL_NOTIFICATIONS
  );

  if (
    !isConfiguredValue(supabaseUrl) ||
    !isValidHttpsUrl(supabaseUrl.trim()) ||
    !isConfiguredValue(supabaseAnonKey)
  ) {
    throw new Error(
      'Production mode requires valid HTTPS VITE_SUPABASE_URL and public VITE_SUPABASE_ANON_KEY environment variables.'
    );
  }

  if (turnstileCaptcha && !isConfiguredValue(turnstileSiteKey)) {
    throw new Error(
      'Production mode with VITE_ENABLE_TURNSTILE=true requires a valid VITE_TURNSTILE_SITE_KEY.'
    );
  }

  return {
    mode: 'production',
    supabaseUrl: supabaseUrl.trim(),
    supabaseAnonKey: supabaseAnonKey.trim(),
    turnstileSiteKey:
      turnstileCaptcha && isConfiguredValue(turnstileSiteKey)
        ? turnstileSiteKey.trim()
        : undefined,
    features: {
      supabasePersistence: true,
      publicApplicationIntake,
      turnstileCaptcha,
      emailNotifications,
    },
  };
};

export const isDemoMode = (config: KynexaRuntimeConfig): boolean =>
  config.mode === 'demo';
