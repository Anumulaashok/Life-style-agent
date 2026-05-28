import AsyncStorage from '@react-native-async-storage/async-storage';

import { env } from '../../config/env';
import {
  formatGeminiQuotaMessage,
  GeminiQuotaError,
  parseGeminiApiError,
  type ParsedGeminiError,
} from './geminiErrors';
import {
  nextUtcMidnight,
  resolveGeminiLimits,
  type GeminiRateLimits,
} from './geminiLimits';

const STORAGE_KEY = '@lifepilot/gemini_quota_v1';

interface PersistedQuotaState {
  model: string;
  dayKey: string;
  dailyCount: number;
  minuteWindowStart: number;
  minuteCount: number;
  blockedUntil: number;
  dailyExhausted: boolean;
  lastRequestAt: number;
}

export interface GeminiQuotaStatus {
  model: string;
  limits: GeminiRateLimits;
  dailyUsed: number;
  dailyRemaining: number;
  minuteUsed: number;
  minuteRemaining: number;
  dailyExhausted: boolean;
  blockedUntil: number | null;
  resetsAt: number;
  canRequest: boolean;
}

class GeminiQuotaManager {
  private state: PersistedQuotaState | null = null;
  private limits: GeminiRateLimits | null = null;
  private hydrated = false;

  async hydrate(model = env.geminiModel): Promise<GeminiQuotaStatus> {
    this.limits = resolveGeminiLimits(model);
    const dayKey = this.currentDayKey();

    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedQuotaState;
        if (parsed.model === model && parsed.dayKey === dayKey) {
          this.state = parsed;
        }
      }
    } catch {
      // ignore corrupt storage
    }

    if (!this.state) {
      this.state = this.freshState(model, dayKey);
      await this.persist();
    }

    this.resetMinuteWindowIfNeeded();
    this.clearExpiredBlock();
    this.hydrated = true;
    return this.getStatus();
  }

  getStatus(): GeminiQuotaStatus {
    const limits = this.limits ?? resolveGeminiLimits(env.geminiModel);
    const state = this.state ?? this.freshState(env.geminiModel, this.currentDayKey());

    const dailyRemaining = Math.max(0, limits.requestsPerDay - state.dailyCount);
    const minuteRemaining = Math.max(
      0,
      limits.requestsPerMinute - state.minuteCount,
    );
    const blockedUntil =
      state.blockedUntil > Date.now() ? state.blockedUntil : null;

    const canRequest =
      !state.dailyExhausted &&
      dailyRemaining > 0 &&
      !blockedUntil &&
      minuteRemaining > 0;

    return {
      model: limits.model,
      limits,
      dailyUsed: state.dailyCount,
      dailyRemaining,
      minuteUsed: state.minuteCount,
      minuteRemaining,
      dailyExhausted: state.dailyExhausted,
      blockedUntil,
      resetsAt: nextUtcMidnight(),
      canRequest,
    };
  }

  /** Load limits and verify the model exists (does not consume generate quota). */
  async fetchRemoteModelInfo(apiKey: string, model: string): Promise<boolean> {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, { method: 'GET' });
      return res.ok;
    } catch {
      return false;
    }
  }

  /**
   * Wait for throttle / block window, or throw if daily quota is exhausted locally.
   */
  async acquireSlot(): Promise<GeminiQuotaStatus> {
    if (!this.hydrated) {
      await this.hydrate();
    }

    const status = this.getStatus();
    const limits = status.limits;
    const state = this.state!;

    if (state.dailyExhausted || status.dailyRemaining <= 0) {
      throw new GeminiQuotaError(
        { kind: 'daily_exhausted', dailyLimit: limits.requestsPerDay, rawMessage: 'local daily cap' },
        formatGeminiQuotaMessage(
          { kind: 'daily_exhausted', dailyLimit: limits.requestsPerDay, rawMessage: '' },
          limits,
        ),
      );
    }

    const now = Date.now();

    if (state.blockedUntil > now) {
      await this.sleep(state.blockedUntil - now);
    }

    const sinceLast = now - state.lastRequestAt;
    if (sinceLast < limits.minIntervalMs) {
      await this.sleep(limits.minIntervalMs - sinceLast);
    }

    this.resetMinuteWindowIfNeeded();

    if (state.minuteCount >= limits.requestsPerMinute) {
      const waitMs = 60_000 - (Date.now() - state.minuteWindowStart);
      if (waitMs > 0) {
        await this.sleep(Math.min(waitMs, 60_000));
        this.resetMinuteWindowIfNeeded();
      }
    }

    return this.getStatus();
  }

  recordSuccess(): void {
    if (!this.state) return;
    const now = Date.now();
    this.resetMinuteWindowIfNeeded();
    this.state.dailyCount += 1;
    this.state.minuteCount += 1;
    this.state.lastRequestAt = now;
    void this.persist();
  }

  applyApiError(error: unknown): GeminiQuotaError {
    const parsed = parseGeminiApiError(error);
    const limits = this.limits ?? resolveGeminiLimits(env.geminiModel);
    this.updateStateFromParsedError(parsed, limits);
    void this.persist();

    const userMessage = formatGeminiQuotaMessage(parsed, limits);
    return new GeminiQuotaError(parsed, userMessage);
  }

  private updateStateFromParsedError(
    parsed: ParsedGeminiError,
    limits: GeminiRateLimits,
  ): void {
    if (!this.state) {
      this.state = this.freshState(env.geminiModel, this.currentDayKey());
    }

    if (parsed.kind === 'daily_exhausted') {
      this.state.dailyExhausted = true;
      this.state.dailyCount = limits.requestsPerDay;
    }

    if (parsed.kind === 'rate_limit' || parsed.kind === 'daily_exhausted') {
      const blockMs = parsed.retryAfterMs ?? 8_000;
      this.state.blockedUntil = Math.max(
        this.state.blockedUntil,
        Date.now() + blockMs,
      );
    }

    if (parsed.dailyLimit && parsed.kind === 'rate_limit') {
      // API reported a daily metric in a 429 — treat as near exhaustion
      if (this.state.dailyCount < parsed.dailyLimit) {
        this.state.dailyCount = parsed.dailyLimit;
      }
    }
  }

  private freshState(model: string, dayKey: string): PersistedQuotaState {
    return {
      model,
      dayKey,
      dailyCount: 0,
      minuteWindowStart: Date.now(),
      minuteCount: 0,
      blockedUntil: 0,
      dailyExhausted: false,
      lastRequestAt: 0,
    };
  }

  private currentDayKey(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private resetMinuteWindowIfNeeded(): void {
    if (!this.state) return;
    if (Date.now() - this.state.minuteWindowStart >= 60_000) {
      this.state.minuteWindowStart = Date.now();
      this.state.minuteCount = 0;
    }
  }

  private clearExpiredBlock(): void {
    if (!this.state) return;
    if (this.state.blockedUntil <= Date.now()) {
      this.state.blockedUntil = 0;
    }
  }

  private async persist(): Promise<void> {
    if (!this.state) return;
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // non-fatal
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const geminiQuotaManager = new GeminiQuotaManager();
