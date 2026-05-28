import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { contextBridge } from '../services/contextBridge';

const STORAGE_KEY = '@lifepilot/privacy';

export interface PrivacySettings {
  monitoringEnabled: boolean;
  localOnlyProcessing: boolean;
  notificationAnalysis: boolean;
  accessibilityContext: boolean;
  usageTracking: boolean;
  excludedPackages: string[];
  sensitivePackages: string[];
}

const DEFAULT_SENSITIVE = [
  'com.whatsapp',
  'com.google.android.apps.messaging',
  'com.android.messaging',
  'com.instagram.android',
];

const DEFAULTS: PrivacySettings = {
  monitoringEnabled: true,
  localOnlyProcessing: true,
  notificationAnalysis: true,
  accessibilityContext: true,
  usageTracking: true,
  excludedPackages: [],
  sensitivePackages: DEFAULT_SENSITIVE,
};

interface PrivacyState extends PrivacySettings {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  update: (patch: Partial<PrivacySettings>) => Promise<void>;
  toggleExcluded: (packageName: string) => Promise<void>;
  syncToNative: () => Promise<void>;
}

export const usePrivacyStore = create<PrivacyState>((set, get) => ({
  ...DEFAULTS,
  hydrated: false,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        set({ ...DEFAULTS, ...JSON.parse(raw), hydrated: true });
      } else {
        set({ hydrated: true });
      }
    } catch {
      set({ hydrated: true });
    }
    await get().syncToNative();
  },

  update: async patch => {
    set(patch);
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        monitoringEnabled: get().monitoringEnabled,
        localOnlyProcessing: get().localOnlyProcessing,
        notificationAnalysis: get().notificationAnalysis,
        accessibilityContext: get().accessibilityContext,
        usageTracking: get().usageTracking,
        excludedPackages: get().excludedPackages,
        sensitivePackages: get().sensitivePackages,
      }),
    );
    await get().syncToNative();
  },

  toggleExcluded: async packageName => {
    const current = get().excludedPackages;
    const next = current.includes(packageName)
      ? current.filter(p => p !== packageName)
      : [...current, packageName];
    await get().update({ excludedPackages: next });
  },

  syncToNative: async () => {
    if (!contextBridge.isSupported) return;
    const s = get();
    await contextBridge.setPrivacyConfig({
      excludedPackages: s.excludedPackages,
      sensitivePackages: s.sensitivePackages,
      localOnlyProcessing: s.localOnlyProcessing,
      monitoringEnabled:
        s.monitoringEnabled &&
        (s.accessibilityContext || s.usageTracking),
    });
  },
}));
