import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { cloudApi } from '../cloud/CloudApiClient';
import { cloudSyncEngine } from '../cloud/CloudSyncEngine';
import type { AuthSession } from '../cloud/types';

const SESSION_KEY = '@lifepilot/cloud-session';

interface CloudState {
  session: AuthSession | null;
  isOnline: boolean;
  lastSyncAt: number | null;
  syncError: string | null;
  isSyncing: boolean;

  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  sync: () => Promise<void>;
}

export const useCloudStore = create<CloudState>((set, get) => ({
  session: null,
  isOnline: cloudApi.isConfigured,
  lastSyncAt: null,
  syncError: null,
  isSyncing: false,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(SESSION_KEY);
      if (raw) {
        const session = JSON.parse(raw) as AuthSession;
        if (session.expiresAt > Date.now()) {
          cloudApi.setToken(session.token);
          set({ session, isOnline: cloudApi.isConfigured });
        }
      }
      const lastSync = await cloudSyncEngine.getLastSyncAt();
      set({ lastSyncAt: lastSync });
    } catch {
      // ignore
    }
  },

  login: async (email, password) => {
    const session = await cloudApi.login(email, password);
    cloudApi.setToken(session.token);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
    set({ session, syncError: null });
    await get().sync();
  },

  register: async (email, password) => {
    const session = await cloudApi.register(email, password);
    cloudApi.setToken(session.token);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
    set({ session, syncError: null });
    await get().sync();
  },

  logout: async () => {
    cloudApi.setToken(null);
    await AsyncStorage.removeItem(SESSION_KEY);
    set({ session: null });
  },

  sync: async () => {
    if (!get().session) return;
    set({ isSyncing: true, syncError: null });
    try {
      await cloudSyncEngine.fullSync();
      const lastSync = await cloudSyncEngine.getLastSyncAt();
      set({ lastSyncAt: lastSync });
    } catch (e) {
      set({ syncError: e instanceof Error ? e.message : 'Sync failed' });
    } finally {
      set({ isSyncing: false });
    }
  },
}));
