import { DeviceEventEmitter, NativeModules, Platform } from 'react-native';

import type { OverlayStatus } from '../overlay/types';

interface FloatingOverlayNative {
  canDrawOverlays: () => Promise<boolean>;
  requestOverlayPermission: () => Promise<boolean>;
  requestBatteryOptimizationExemption: () => Promise<boolean>;
  isBatteryOptimizationIgnored: () => Promise<boolean>;
  showSystemOverlay: () => Promise<boolean>;
  hideSystemOverlay: () => Promise<boolean>;
  isSystemOverlayShowing: () => Promise<boolean>;
  setOverlayAlwaysOn: (enabled: boolean) => Promise<boolean>;
  isOverlayAlwaysOn: () => Promise<boolean>;
  setOverlayEnabled: (enabled: boolean) => Promise<boolean>;
  setBubbleAlpha: (alpha: number) => Promise<boolean>;
  setMiniPanelContent: (title: string, body: string, hint: string | null) => Promise<boolean>;
  showSuggestionPanel: (title: string, body: string, hint: string | null) => Promise<boolean>;
  setOverlayWidgets: (
    focusMinutes: number,
    tasksRemaining: number,
    mode: string,
    expanded: boolean,
  ) => Promise<boolean>;
  setOverlayIntelligence: (productivityScore: number, mood: string) => Promise<boolean>;
  setOnboardingComplete: () => Promise<boolean>;
  isOnboardingComplete: () => Promise<boolean>;
  consumePendingOverlayAction: () => Promise<string | null>;
  getOverlayStatus: () => Promise<OverlayStatus>;
  addListener: (event: string) => void;
  removeListeners: (count: number) => void;
}

const NativeOverlay = NativeModules.FloatingOverlayModule as
  | FloatingOverlayNative
  | undefined;

// Native OverlayEventEmitter uses DeviceEventManagerModule, so subscribe via
// DeviceEventEmitter — not NativeEventEmitter — to avoid Fabric/Bridgeless warnings.
export const overlayEventEmitter =
  Platform.OS === 'android' && NativeOverlay ? DeviceEventEmitter : null;

export const overlayBridge = {
  isSupported: Platform.OS === 'android' && !!NativeOverlay,

  async canDrawOverlays(): Promise<boolean> {
    return NativeOverlay?.canDrawOverlays?.() ?? false;
  },

  async requestOverlayPermission(): Promise<boolean> {
    return NativeOverlay?.requestOverlayPermission?.() ?? false;
  },

  async requestBatteryOptimizationExemption(): Promise<boolean> {
    return NativeOverlay?.requestBatteryOptimizationExemption?.() ?? false;
  },

  async isBatteryOptimizationIgnored(): Promise<boolean> {
    return NativeOverlay?.isBatteryOptimizationIgnored?.() ?? true;
  },

  async showSystemOverlay(): Promise<void> {
    await NativeOverlay?.showSystemOverlay?.();
  },

  async hideSystemOverlay(): Promise<void> {
    await NativeOverlay?.hideSystemOverlay?.();
  },

  async isSystemOverlayShowing(): Promise<boolean> {
    return NativeOverlay?.isSystemOverlayShowing?.() ?? false;
  },

  async setAlwaysOn(enabled: boolean): Promise<void> {
    await NativeOverlay?.setOverlayAlwaysOn?.(enabled);
  },

  async isAlwaysOn(): Promise<boolean> {
    return NativeOverlay?.isOverlayAlwaysOn?.() ?? false;
  },

  async setEnabled(enabled: boolean): Promise<void> {
    await NativeOverlay?.setOverlayEnabled?.(enabled);
  },

  async setBubbleAlpha(alpha: number): Promise<void> {
    await NativeOverlay?.setBubbleAlpha?.(alpha);
  },

  async setMiniPanelContent(title: string, body: string, hint?: string): Promise<void> {
    try {
      await NativeOverlay?.setMiniPanelContent?.(title, body, hint ?? null);
    } catch {
      // Panel closed
    }
  },

  async showSuggestionPanel(
    title: string,
    body: string,
    hint?: string,
  ): Promise<void> {
    try {
      await NativeOverlay?.showSuggestionPanel?.(title, body, hint ?? null);
    } catch {
      // Overlay detached
    }
  },

  async setOnboardingComplete(): Promise<void> {
    await NativeOverlay?.setOnboardingComplete?.();
  },

  async isOnboardingComplete(): Promise<boolean> {
    return NativeOverlay?.isOnboardingComplete?.() ?? false;
  },

  async consumePendingAction(): Promise<string | null> {
    return NativeOverlay?.consumePendingOverlayAction?.() ?? null;
  },

  async getStatus(): Promise<OverlayStatus | null> {
    return NativeOverlay?.getOverlayStatus?.() ?? null;
  },

  async setOverlayWidgets(
    focusMinutes: number,
    tasksRemaining: number,
    mode: string,
    expanded: boolean,
  ): Promise<void> {
    try {
      await NativeOverlay?.setOverlayWidgets?.(
        focusMinutes,
        tasksRemaining,
        mode,
        expanded,
      );
    } catch {
      // Overlay may be detaching — ignore race with privacy hide
    }
  },

  async setOverlayIntelligence(
    productivityScore: number,
    mood: string,
  ): Promise<void> {
    try {
      await NativeOverlay?.setOverlayIntelligence?.(productivityScore, mood);
    } catch {
      // Overlay may be detaching — ignore race with privacy hide
    }
  },
};
