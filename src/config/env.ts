import {
  AI_CACHE_ENABLED,
  AI_CACHE_TTL_MS,
  AI_PREFER_LOCAL,
  ANALYTICS_ENABLED,
  APP_ENV,
  CLOUD_SYNC_ENABLED,
  CLOUD_API_URL,
  REMOTE_CONFIG_URL,
  CRASH_REPORTING_ENABLED,
  DEFAULT_PERSONALITY_MODE,
  GEMINI_API_KEY,
  GEMINI_MAX_RETRIES,
  GEMINI_MODEL,
  GEMINI_TIMEOUT_MS,
  GEMINI_RPM_LIMIT,
  GEMINI_RPD_LIMIT,
  GEMINI_MIN_INTERVAL_MS,
  SENTRY_DSN,
  SUBSCRIPTION_TIER_DEV,
  VOICE_CONTINUOUS_LISTENING,
  VOICE_LANGUAGE,
  VOICE_WAKE_WORD_ENABLED,
  OVERLAY_ALWAYS_ON,
  OCR_LOCAL_ONLY,
  EXECUTION_APPROVAL_MODE,
  EXECUTION_READ_ONLY,
  MEMORY_ENCRYPTION_ENABLED,
  LOCAL_FIRST_PROCESSING,
} from '@env';

import type { ApprovalMode } from '../approval/types';
import type { PersonalityMode } from '../intelligence/emotional/types';
import type { SubscriptionTier } from '../monetization/types';

function parseBool(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value === '') return defaultValue;
  return value.toLowerCase() === 'true' || value === '1';
}

const PERSONALITY_MODES: PersonalityMode[] = [
  'motivational',
  'strict_accountability',
  'chill_hacker',
  'executive_assistant',
];

const SUBSCRIPTION_TIERS: SubscriptionTier[] = ['free', 'pro', 'enterprise'];

const APPROVAL_MODES: ApprovalMode[] = [
  'manual',
  'assisted',
  'trusted_apps',
  'read_only',
];

function parsePersonalityMode(value: string | undefined): PersonalityMode {
  const normalized = value?.trim() as PersonalityMode | undefined;
  if (normalized && PERSONALITY_MODES.includes(normalized)) {
    return normalized;
  }
  return 'motivational';
}

function parseSubscriptionTier(value: string | undefined): SubscriptionTier | null {
  const normalized = value?.trim() as SubscriptionTier | undefined;
  if (normalized && SUBSCRIPTION_TIERS.includes(normalized)) {
    return normalized;
  }
  return null;
}

export const env = {
  // Gemini
  geminiApiKey: GEMINI_API_KEY?.trim() ?? '',
  geminiModel: GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
  geminiTimeoutMs: Number(GEMINI_TIMEOUT_MS) || 30_000,
  geminiMaxRetries: Number(GEMINI_MAX_RETRIES) || 2,
  geminiRpmLimit: GEMINI_RPM_LIMIT?.trim() ?? '',
  geminiRpdLimit: GEMINI_RPD_LIMIT?.trim() ?? '',
  geminiMinIntervalMs: GEMINI_MIN_INTERVAL_MS?.trim() ?? '',

  // Hybrid AI
  aiCacheEnabled: parseBool(AI_CACHE_ENABLED, true),
  aiCacheTtlMs: Number(AI_CACHE_TTL_MS) || 86_400_000,
  aiPreferLocal: parseBool(AI_PREFER_LOCAL, false),

  // App
  appEnv: (APP_ENV?.trim() || 'development') as
    | 'development'
    | 'staging'
    | 'production',

  // Voice
  voiceWakeWordEnabled: parseBool(VOICE_WAKE_WORD_ENABLED, true),
  voiceContinuousListening: parseBool(VOICE_CONTINUOUS_LISTENING, false),
  voiceLanguage: VOICE_LANGUAGE?.trim() || 'en-US',

  // Personality
  defaultPersonalityMode: parsePersonalityMode(DEFAULT_PERSONALITY_MODE),

  // Analytics & monitoring
  analyticsEnabled: parseBool(ANALYTICS_ENABLED, true),
  crashReportingEnabled: parseBool(CRASH_REPORTING_ENABLED, true),
  sentryDsn: SENTRY_DSN?.trim() ?? '',

  // Monetization (dev overrides)
  subscriptionTierDev: parseSubscriptionTier(SUBSCRIPTION_TIER_DEV),
  cloudSyncEnabled: parseBool(CLOUD_SYNC_ENABLED, false),
  cloudApiUrl: CLOUD_API_URL?.trim() || 'http://localhost:8787',
  remoteConfigUrl: REMOTE_CONFIG_URL?.trim() ?? '',

  overlayAlwaysOn: parseBool(OVERLAY_ALWAYS_ON, true),
  ocrLocalOnly: parseBool(OCR_LOCAL_ONLY, true),

  executionApprovalMode: (() => {
    const m = EXECUTION_APPROVAL_MODE?.trim() as ApprovalMode | undefined;
    return m && APPROVAL_MODES.includes(m) ? m : 'assisted';
  })(),
  executionReadOnly: parseBool(EXECUTION_READ_ONLY, false),

  memoryEncryptionEnabled: parseBool(MEMORY_ENCRYPTION_ENABLED, true),
  localFirstProcessing: parseBool(LOCAL_FIRST_PROCESSING, true),
} as const;

export function isGeminiConfigured(): boolean {
  if (env.aiPreferLocal) return false;
  return env.geminiApiKey.length > 0;
}

export function isProduction(): boolean {
  return env.appEnv === 'production';
}
