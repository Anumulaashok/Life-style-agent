import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ChatMessage } from '../types';
import {
  MEMORY_STORAGE_KEYS,
  type MemorySnapshot,
  type UserPreferences,
} from './types';

const DEFAULT_PREFERENCES: UserPreferences = {
  preferredTone: 'balanced',
};

const EMPTY_SNAPSHOT: MemorySnapshot = {
  shortTermMessages: [],
  goals: [],
  preferences: DEFAULT_PREFERENCES,
  routines: [],
  behavioral: [],
  productivity: {},
  lastUpdated: Date.now(),
};

class MemoryStore {
  async loadSnapshot(): Promise<MemorySnapshot> {
    try {
      const raw = await AsyncStorage.getItem(MEMORY_STORAGE_KEYS.snapshot);
      if (!raw) {
        return { ...EMPTY_SNAPSHOT };
      }
      return { ...EMPTY_SNAPSHOT, ...JSON.parse(raw) };
    } catch {
      return { ...EMPTY_SNAPSHOT };
    }
  }

  async saveSnapshot(snapshot: MemorySnapshot): Promise<void> {
    await AsyncStorage.setItem(
      MEMORY_STORAGE_KEYS.snapshot,
      JSON.stringify({ ...snapshot, lastUpdated: Date.now() }),
    );
  }

  async loadMessages(): Promise<ChatMessage[]> {
    try {
      const raw = await AsyncStorage.getItem(MEMORY_STORAGE_KEYS.messages);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  async saveMessages(messages: ChatMessage[]): Promise<void> {
    const trimmed = messages.slice(-80);
    await AsyncStorage.setItem(
      MEMORY_STORAGE_KEYS.messages,
      JSON.stringify(trimmed),
    );
  }

  async loadPreferences(): Promise<UserPreferences> {
    try {
      const raw = await AsyncStorage.getItem(MEMORY_STORAGE_KEYS.preferences);
      return raw
        ? { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) }
        : DEFAULT_PREFERENCES;
    } catch {
      return DEFAULT_PREFERENCES;
    }
  }

  async savePreferences(prefs: UserPreferences): Promise<void> {
    await AsyncStorage.setItem(
      MEMORY_STORAGE_KEYS.preferences,
      JSON.stringify(prefs),
    );
  }

  async clearAll(): Promise<void> {
    await Promise.all(
      Object.values(MEMORY_STORAGE_KEYS).map(key => AsyncStorage.removeItem(key)),
    );
  }
}

export const memoryStore = new MemoryStore();
