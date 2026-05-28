import AsyncStorage from '@react-native-async-storage/async-storage';

import { env } from '../config/env';

const PREFIX = '@lifepilot/secure/';

/**
 * Local-first memory wrapper — encodes at rest when encryption enabled (dev: base64).
 * Replace with platform KeyStore + AES in production.
 */
export class SecureMemoryStore {
  async set(key: string, value: unknown): Promise<void> {
    const raw = JSON.stringify(value);
    const stored = env.memoryEncryptionEnabled ? this.encode(raw) : raw;
    await AsyncStorage.setItem(PREFIX + key, stored);
  }

  async get<T>(key: string): Promise<T | null> {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    if (!raw) return null;
    try {
      const decoded = env.memoryEncryptionEnabled ? this.decode(raw) : raw;
      return JSON.parse(decoded) as T;
    } catch {
      return null;
    }
  }

  async remove(key: string): Promise<void> {
    await AsyncStorage.removeItem(PREFIX + key);
  }

  private encode(text: string): string {
    const b64 = (globalThis as { btoa?: (s: string) => string }).btoa;
    if (b64) {
      return b64(unescape(encodeURIComponent(text)));
    }
    return text;
  }

  private decode(encoded: string): string {
    const dec = (globalThis as { atob?: (s: string) => string }).atob;
    if (dec) {
      return decodeURIComponent(escape(dec(encoded)));
    }
    return encoded;
  }
}

export const secureMemoryStore = new SecureMemoryStore();
