/**
 * Runtime environment configuration separating:
 * - VITE_APP_MODE: "demo" | "production" (defaults to "demo")
 * - VITE_DATA_SOURCE: "local_demo" | "supabase_local" (defaults to "local_demo")
 *
 * Behavior:
 * - Default (omitted env vars): Demo Mode + LocalDemoRepository (localStorage, ZERO creds).
 * - Persistence Demo Mode (VITE_DATA_SOURCE="supabase_local"): requires local Supabase
 *   VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY and connects exclusively to local Supabase.
 *   Never falls back silently to cloud projects or mock fixtures on misconfiguration.
 * - Production Mode (VITE_APP_MODE="production"): strictly requires HTTPS Supabase config.
 */

export type KynexaAppMode = 'demo' | 'production';
export type KynexaDataSource = 'local_demo' | 'supabase_local';

export interface KynexaEnabledFeatures {
  readonly supabasePersistence: boolean;
  readonly publicApplicationIntake: boolean;
  readonly turnstileCaptcha: boolean;
  readonly emailNotifications: boolean;
}

export interface KynexaRuntimeConfig {
  mode: KynexaAppMode;
  dataSource: KynexaDataSource;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  localDemoAuthPassword?: string;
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

const isValidLocalSupabaseUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    const isLoopback = host === '127.0.0.1' || host === 'localhost' || host === '0.0.0.0';
    return (
      isLoopback &&
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      Boolean(parsed.port || parsed.protocol === 'https:')
    );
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

  const rawDataSourceValue =
    typeof metaEnv.VITE_DATA_SOURCE === 'string'
      ? metaEnv.VITE_DATA_SOURCE.trim().toLowerCase()
      : '';
  const rawDataSource = rawDataSourceValue || 'local_demo';

  if (rawDataSource !== 'local_demo' && rawDataSource !== 'supabase_local') {
    throw new Error(
      `Invalid VITE_DATA_SOURCE "${rawDataSource}". Expected "local_demo" or "supabase_local".`
    );
  }

  const mode: KynexaAppMode = rawMode;
  const dataSource: KynexaDataSource = rawDataSource;
  const supabaseAnonKey = metaEnv.VITE_SUPABASE_ANON_KEY;

  if (looksLikeSecretServerKey(supabaseAnonKey)) {
    throw new Error(
      'Security violation: VITE_SUPABASE_ANON_KEY must NEVER contain a Supabase service_role or sb_secret_ key.'
    );
  }

  // Local Supabase Persistence Mode (explicitly enabled via VITE_DATA_SOURCE=supabase_local)
  if (mode === 'demo' && dataSource === 'supabase_local') {
    const supabaseUrl = metaEnv.VITE_SUPABASE_URL;
    if (
      !isConfiguredValue(supabaseUrl) ||
      !isValidLocalSupabaseUrl(supabaseUrl.trim()) ||
      !isConfiguredValue(supabaseAnonKey)
    ) {
      throw new Error(
        'VITE_DATA_SOURCE=supabase_local requires a local VITE_SUPABASE_URL (e.g. http://127.0.0.1:54321) and public VITE_SUPABASE_ANON_KEY.'
      );
    }

    return {
      mode: 'demo',
      dataSource: 'supabase_local',
      supabaseUrl: supabaseUrl.trim(),
      supabaseAnonKey: supabaseAnonKey.trim(),
      localDemoAuthPassword: metaEnv.VITE_LOCAL_DEMO_AUTH_PASSWORD?.trim() || undefined,
      turnstileSiteKey: undefined,
      features: {
        supabasePersistence: true,
        publicApplicationIntake: true,
        turnstileCaptcha: false,
        emailNotifications: false,
      },
    };
  }

  // Default Demo Mode (local_demo): zero external credentials required; all external services disabled
  if (mode === 'demo') {
    return {
      mode: 'demo',
      dataSource: 'local_demo',
      supabaseUrl: undefined,
      supabaseAnonKey: undefined,
      localDemoAuthPassword: undefined,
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
    dataSource,
    supabaseUrl: supabaseUrl.trim(),
    supabaseAnonKey: supabaseAnonKey.trim(),
    localDemoAuthPassword: undefined,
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
