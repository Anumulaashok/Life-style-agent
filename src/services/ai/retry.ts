import {
  formatGeminiQuotaMessage,
  GeminiQuotaError,
  parseGeminiApiError,
  type ParsedGeminiError,
} from './geminiErrors';
import { geminiQuotaManager } from './GeminiQuotaManager';
import { resolveGeminiLimits } from './geminiLimits';
import { env } from '../../config/env';

const TRANSIENT_CODES = ['UNAVAILABLE', 'DEADLINE_EXCEEDED', '503', '500'];

export function isRetryableError(error: unknown): boolean {
  if (error instanceof GeminiQuotaError) {
    return error.kind === 'rate_limit' || error.kind === 'transient';
  }
  const message =
    error instanceof Error ? error.message : String(error ?? '');
  if (message.includes('429') && /PerDay|daily|free_tier_requests/i.test(message)) {
    return false;
  }
  return (
    message.includes('429') ||
    TRANSIENT_CODES.some(code => message.includes(code))
  );
}

function shouldRetryParsed(parsed: ParsedGeminiError, attempt: number, maxRetries: number): boolean {
  if (attempt >= maxRetries) return false;
  if (parsed.kind === 'daily_exhausted') return false;
  if (parsed.kind === 'rate_limit' || parsed.kind === 'transient') return true;
  return isRetryableError({ message: parsed.rawMessage } as Error);
}

function delayForParsed(parsed: ParsedGeminiError, attempt: number): number {
  if (parsed.retryAfterMs && parsed.retryAfterMs > 0) {
    return parsed.retryAfterMs + 200;
  }
  return 600 * 2 ** attempt;
}

/**
 * Quota-aware retry: respects server retryDelay, skips retries when daily quota is exhausted.
 */
export async function withGeminiRetry<T>(
  fn: () => Promise<T>,
  maxRetries = env.geminiMaxRetries,
): Promise<T> {
  let lastError: unknown;
  const limits = resolveGeminiLimits(env.geminiModel);

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const parsed = parseGeminiApiError(error);
      geminiQuotaManager.applyApiError(error);

      if (!shouldRetryParsed(parsed, attempt, maxRetries)) {
        const quotaError = new GeminiQuotaError(
          parsed,
          formatGeminiQuotaMessage(parsed, limits),
        );
        throw quotaError;
      }

      const delay = delayForParsed(parsed, attempt);
      await new Promise<void>(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

/** @deprecated Use withGeminiRetry */
export const withRetry = withGeminiRetry;
