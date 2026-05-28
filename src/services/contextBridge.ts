import {
  NativeEventEmitter,
  NativeModules,
  Platform,
} from 'react-native';

import type { ContextSnapshot, PermissionsStatus } from '../context/types';

interface LifePilotContextNative {
  getPermissionsStatus: () => Promise<PermissionsStatus>;
  openNotificationListenerSettings: () => void;
  openAccessibilitySettings: () => void;
  openUsageAccessSettings: () => void;
  getCurrentContext: () => Promise<ContextSnapshot>;
  setPrivacyConfig: (
    excludedPackages: string[],
    sensitivePackages: string[],
    localOnlyProcessing: boolean,
    monitoringEnabled: boolean,
  ) => Promise<boolean>;
  startMonitoring: () => Promise<boolean>;
  stopMonitoring: () => Promise<boolean>;
}

const NativeContext = NativeModules.LifePilotContextModule as
  | LifePilotContextNative
  | undefined;

export const CONTEXT_UPDATE_EVENT = 'LifePilotContextUpdate';

export const contextBridge = {
  isSupported: Platform.OS === 'android' && !!NativeContext,

  async getPermissionsStatus(): Promise<PermissionsStatus> {
    if (!NativeContext) {
      return {
        notificationListener: false,
        accessibility: false,
        usageStats: false,
      };
    }
    return NativeContext.getPermissionsStatus();
  },

  openNotificationListenerSettings(): void {
    NativeContext?.openNotificationListenerSettings();
  },

  openAccessibilitySettings(): void {
    NativeContext?.openAccessibilitySettings();
  },

  openUsageAccessSettings(): void {
    NativeContext?.openUsageAccessSettings();
  },

  async getCurrentContext(): Promise<ContextSnapshot | null> {
    if (!NativeContext) return null;
    return NativeContext.getCurrentContext();
  },

  async setPrivacyConfig(config: {
    excludedPackages: string[];
    sensitivePackages: string[];
    localOnlyProcessing: boolean;
    monitoringEnabled: boolean;
  }): Promise<void> {
    if (!NativeContext) return;
    await NativeContext.setPrivacyConfig(
      config.excludedPackages,
      config.sensitivePackages,
      config.localOnlyProcessing,
      config.monitoringEnabled,
    );
  },

  async startMonitoring(): Promise<boolean> {
    if (!NativeContext) return false;
    return NativeContext.startMonitoring();
  },

  async stopMonitoring(): Promise<boolean> {
    if (!NativeContext) return false;
    return NativeContext.stopMonitoring();
  },

  subscribe(listener: (snapshot: ContextSnapshot) => void): () => void {
    if (!NativeContext) {
      return () => {};
    }
    const emitter = new NativeEventEmitter(NativeContext as never);
    const sub = emitter.addListener(CONTEXT_UPDATE_EVENT, listener);
    return () => sub.remove();
  },
};
