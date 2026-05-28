declare module '@env' {
  export const GEMINI_API_KEY: string;
  export const GEMINI_MODEL: string;
  export const GEMINI_TIMEOUT_MS: string;
  export const GEMINI_MAX_RETRIES: string;
  export const GEMINI_RPM_LIMIT: string;
  export const GEMINI_RPD_LIMIT: string;
  export const GEMINI_MIN_INTERVAL_MS: string;

  export const AI_CACHE_ENABLED: string;
  export const AI_CACHE_TTL_MS: string;
  export const AI_PREFER_LOCAL: string;

  export const APP_ENV: string;

  export const VOICE_WAKE_WORD_ENABLED: string;
  export const VOICE_CONTINUOUS_LISTENING: string;
  export const VOICE_LANGUAGE: string;

  export const DEFAULT_PERSONALITY_MODE: string;

  export const ANALYTICS_ENABLED: string;
  export const CRASH_REPORTING_ENABLED: string;
  export const SENTRY_DSN: string;

  export const SUBSCRIPTION_TIER_DEV: string;
  export const CLOUD_SYNC_ENABLED: string;
  export const CLOUD_API_URL: string;
  export const REMOTE_CONFIG_URL: string;

  export const OVERLAY_ALWAYS_ON: string;
  export const OCR_LOCAL_ONLY: string;

  export const EXECUTION_APPROVAL_MODE: string;
  export const EXECUTION_READ_ONLY: string;

  export const MEMORY_ENCRYPTION_ENABLED: string;
  export const LOCAL_FIRST_PROCESSING: string;
}
