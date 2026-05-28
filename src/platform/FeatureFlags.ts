import AsyncStorage from '@react-native-async-storage/async-storage';

import { env } from '../config/env';

export interface FeatureFlags {
  cloudSync: boolean;
  marketplace: boolean;
  advancedCoding: boolean;
  executionSandbox: boolean;
  overlayMiniDashboard: boolean;
  voiceContinuous: boolean;
  teamWorkspaces: boolean;
}

const KEY = '@lifepilot/feature-flags';

const DEFAULTS: FeatureFlags = {
  cloudSync: env.cloudSyncEnabled,
  marketplace: true,
  advancedCoding: true,
  executionSandbox: true,
  overlayMiniDashboard: true,
  voiceContinuous: env.voiceContinuousListening,
  teamWorkspaces: env.subscriptionTierDev === 'enterprise',
};

export class FeatureFlagService {
  private flags: FeatureFlags = { ...DEFAULTS };

  async hydrate(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) this.flags = { ...DEFAULTS, ...JSON.parse(raw) };
    } catch {
      this.flags = { ...DEFAULTS };
    }

    if (env.remoteConfigUrl) {
      try {
        const res = await fetch(env.remoteConfigUrl);
        const remote = (await res.json()) as Partial<FeatureFlags>;
        this.flags = { ...this.flags, ...remote };
      } catch {
        // use local
      }
    }
  }

  get(): FeatureFlags {
    return { ...this.flags };
  }

  isEnabled(key: keyof FeatureFlags): boolean {
    return this.flags[key];
  }
}

export const featureFlags = new FeatureFlagService();
