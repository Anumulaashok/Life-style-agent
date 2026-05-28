export type GeminiQuotaKind = 'daily_exhausted' | 'rate_limit' | 'transient' | 'unknown';

export interface ParsedGeminiError {
  kind: GeminiQuotaKind;
  statusCode?: number;
  retryAfterMs?: number;
  dailyLimit?: number;
  quotaMetric?: string;
  rawMessage: string;
}

export class GeminiQuotaError extends Error {
  readonly kind: GeminiQuotaKind;
  readonly retryAfterMs?: number;
  readonly dailyLimit?: number;

  constructor(parsed: ParsedGeminiError, userMessage: string) {
    super(userMessage);
    this.name = 'GeminiQuotaError';
    this.kind = parsed.kind;
    this.retryAfterMs = parsed.retryAfterMs;
    this.dailyLimit = parsed.dailyLimit;
  }
}

export function parseGeminiApiError(error: unknown): ParsedGeminiError {
  const rawMessage =
    error instanceof Error ? error.message : String(error ?? 'Unknown error');

  const statusMatch = rawMessage.match(/\[(429|503|500)\]/);
  const statusCode = statusMatch ? Number(statusMatch[1]) : undefined;

  const retrySecMatch = rawMessage.match(/retry in ([\d.]+)s/i);
  const retryAfterMs = retrySecMatch
    ? Math.ceil(Number(retrySecMatch[1]) * 1000)
    : undefined;

  const limitMatch = rawMessage.match(/limit:\s*(\d+)/i);
  const dailyLimit = limitMatch ? Number(limitMatch[1]) : undefined;

  const quotaMetricMatch = rawMessage.match(
    /QuotaFailure for name ([^\s,]+)/i,
  );
  const quotaMetric = quotaMetricMatch?.[1];

  const isDailyQuota =
    /PerDay|free_tier_requests|GenerateRequestsPerDay/i.test(rawMessage) ||
    (quotaMetric?.includes('PerDay') ?? false);

  const isRateLimit =
    statusCode === 429 ||
    rawMessage.includes('RESOURCE_EXHAUSTED') ||
    rawMessage.includes('Too Many Requests');

  if (
    isDailyQuota &&
    (rawMessage.includes('exceeded') ||
      rawMessage.includes('Quota exceeded') ||
      /GenerateRequestsPerDay/i.test(rawMessage))
  ) {
    return {
      kind: 'daily_exhausted',
      statusCode,
      retryAfterMs,
      dailyLimit,
      quotaMetric,
      rawMessage,
    };
  }

  if (isRateLimit) {
    return {
      kind: 'rate_limit',
      statusCode,
      retryAfterMs,
      dailyLimit,
      quotaMetric,
      rawMessage,
    };
  }

  if (statusCode === 503 || rawMessage.includes('UNAVAILABLE')) {
    return { kind: 'transient', statusCode, retryAfterMs, rawMessage };
  }

  return { kind: 'unknown', statusCode, retryAfterMs, rawMessage };
}

export function formatGeminiQuotaMessage(
  parsed: ParsedGeminiError,
  limits?: { requestsPerDay: number; requestsPerMinute: number },
): string {
  const daily = parsed.dailyLimit ?? limits?.requestsPerDay ?? 20;
  const rpm = limits?.requestsPerMinute ?? 10;

  if (parsed.kind === 'daily_exhausted') {
    return (
      `Gemini free-tier daily limit reached (${daily} requests/day for this model). ` +
      `LifePilot switched to offline mode until the quota resets at midnight UTC. ` +
      `Upgrade billing at Google AI Studio or wait for reset.`
    );
  }

  if (parsed.kind === 'rate_limit') {
    const waitSec = parsed.retryAfterMs
      ? Math.ceil(parsed.retryAfterMs / 1000)
      : 8;
    return (
      `Gemini rate limit (${rpm} requests/min on free tier). ` +
      `Retrying in ~${waitSec}s…`
    );
  }

  if (parsed.kind === 'transient') {
    return 'Gemini is temporarily unavailable. Retrying…';
  }

  return 'Gemini request failed. Using offline assistant.';
}

export function isGeminiQuotaError(error: unknown): error is GeminiQuotaError {
  return error instanceof GeminiQuotaError;
}
