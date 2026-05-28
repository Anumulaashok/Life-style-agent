import AsyncStorage from '@react-native-async-storage/async-storage';

import { env } from '../../config/env';
import type { AIMessage, GenerateResult } from './types';

const CACHE_KEY = '@lifepilot/ai_response_cache_v1';
const MAX_ENTRIES = 80;

interface CacheEntry {
  key: string;
  result: GenerateResult;
  createdAt: number;
}

function hashMessages(messages: AIMessage[], systemInstruction?: string): string {
  const payload = JSON.stringify({
    systemInstruction: systemInstruction?.slice(0, 200),
    messages: messages.slice(-6).map(m => ({ r: m.role, c: m.content.slice(0, 500) })),
  });
  let hash = 0;
  for (let i = 0; i < payload.length; i++) {
    hash = (hash << 5) - hash + payload.charCodeAt(i);
    hash |= 0;
  }
  return `h${Math.abs(hash)}`;
}

export class ResponseCache {
  private entries: CacheEntry[] = [];

  async hydrate(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CacheEntry[];
        const now = Date.now();
        this.entries = parsed.filter(e => now - e.createdAt < env.aiCacheTtlMs);
      }
    } catch {
      this.entries = [];
    }
  }

  get(messages: AIMessage[], systemInstruction?: string): GenerateResult | null {
    if (!env.aiCacheEnabled) return null;
    const key = hashMessages(messages, systemInstruction);
    const entry = this.entries.find(e => e.key === key);
    if (!entry) return null;
    if (Date.now() - entry.createdAt > env.aiCacheTtlMs) return null;
    return entry.result;
  }

  async set(
    messages: AIMessage[],
    result: GenerateResult,
    systemInstruction?: string,
  ): Promise<void> {
    if (!env.aiCacheEnabled) return;
    const key = hashMessages(messages, systemInstruction);
    this.entries = [
      { key, result, createdAt: Date.now() },
      ...this.entries.filter(e => e.key !== key),
    ].slice(0, MAX_ENTRIES);
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(this.entries));
  }

  async clear(): Promise<void> {
    this.entries = [];
    await AsyncStorage.removeItem(CACHE_KEY);
  }
}

export const responseCache = new ResponseCache();
