import { env } from '../../config/env';

/** Documented Gemini API free-tier defaults (per model). Override via .env. */
export const GEMINI_FREE_TIER_LIMITS: Record<
  string,
  { requestsPerMinute: number; requestsPerDay: number; minIntervalMs: number }
> = {
  'gemini-2.5-flash': {
    requestsPerMinute: 10,
    requestsPerDay: 20,
    minIntervalMs: 2_000,
  },
  'gemini-2.5-flash-lite': {
    requestsPerMinute: 15,
    requestsPerDay: 20,
    minIntervalMs: 1_500,
  },
  'gemini-2.0-flash': {
    requestsPerMinute: 15,
    requestsPerDay: 20,
    minIntervalMs: 1_500,
  },
  'gemini-1.5-flash': {
    requestsPerMinute: 15,
    requestsPerDay: 20,
    minIntervalMs: 1_500,
  },
};

export interface GeminiRateLimits {
  model: string;
  requestsPerMinute: number;
  requestsPerDay: number;
  minIntervalMs: number;
  source: 'env' | 'model-default' | 'fallback';
}

export function resolveGeminiLimits(model: string): GeminiRateLimits {
  const defaults =
    GEMINI_FREE_TIER_LIMITS[model] ?? GEMINI_FREE_TIER_LIMITS['gemini-2.5-flash'];

  const rpmFromEnv = Number(env.geminiRpmLimit);
  const rpdFromEnv = Number(env.geminiRpdLimit);
  const intervalFromEnv = Number(env.geminiMinIntervalMs);

  const hasEnvOverride =
    Number.isFinite(rpmFromEnv) && rpmFromEnv > 0 ||
    Number.isFinite(rpdFromEnv) && rpdFromEnv > 0 ||
    Number.isFinite(intervalFromEnv) && intervalFromEnv > 0;

  return {
    model,
    requestsPerMinute:
      Number.isFinite(rpmFromEnv) && rpmFromEnv > 0
        ? rpmFromEnv
        : defaults.requestsPerMinute,
    requestsPerDay:
      Number.isFinite(rpdFromEnv) && rpdFromEnv > 0
        ? rpdFromEnv
        : defaults.requestsPerDay,
    minIntervalMs:
      Number.isFinite(intervalFromEnv) && intervalFromEnv > 0
        ? intervalFromEnv
        : defaults.minIntervalMs,
    source: hasEnvOverride ? 'env' : model in GEMINI_FREE_TIER_LIMITS ? 'model-default' : 'fallback',
  };
}

/** Next UTC midnight — when Gemini free-tier daily counters reset. */
export function nextUtcMidnight(from = Date.now()): number {
  const d = new Date(from);
  d.setUTCHours(24, 0, 0, 0);
  return d.getTime();
}
