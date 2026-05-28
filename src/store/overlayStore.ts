import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { env } from '../config/env';
import type { OverlayStatus } from '../overlay/types';
import { overlayBridge } from '../services/overlayBridge';

const ONBOARDING_KEY = '@lifepilot/overlay-onboarding-complete';

interface OverlayState {
  status: OverlayStatus | null;
  nativeOverlayActive: boolean;
  alwaysOn: boolean;
  onboardingComplete: boolean;
  showInAppRadial: boolean;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  refreshStatus: () => Promise<void>;
  enableSystemOverlay: () => Promise<boolean>;
  disableSystemOverlay: () => Promise<void>;
  setAlwaysOn: (value: boolean) => Promise<void>;
  setShowInAppRadial: (value: boolean) => void;
  completeOnboarding: () => Promise<void>;
}

async function readOnboardingComplete(): Promise<boolean> {
  try {
    const stored = await AsyncStorage.getItem(ONBOARDING_KEY);
    if (stored === 'true') return true;
  } catch {
    // ignore
  }
  if (!overlayBridge.isSupported) return false;
  return overlayBridge.isOnboardingComplete();
}

export const useOverlayStore = create<OverlayState>((set, get) => ({
  status: null,
  nativeOverlayActive: false,
  alwaysOn: true,
  onboardingComplete: false,
  showInAppRadial: false,
  hydrated: false,

  hydrate: async () => {
    if (!overlayBridge.isSupported) {
      const fromStorage = await readOnboardingComplete();
      set({ onboardingComplete: fromStorage, hydrated: true });
      return;
    }

    const [nativeAlwaysOn, status, onboardingComplete] = await Promise.all([
      overlayBridge.isAlwaysOn(),
      overlayBridge.getStatus(),
      readOnboardingComplete(),
    ]);

    const alwaysOn = nativeAlwaysOn || env.overlayAlwaysOn;
    if (env.overlayAlwaysOn && !nativeAlwaysOn) {
      await overlayBridge.setAlwaysOn(true);
    }

    // Never downgrade onboarding — prevents loop after completing step 3
    const mergedOnboarding =
      get().onboardingComplete || onboardingComplete;

    set({
      onboardingComplete: mergedOnboarding,
      alwaysOn,
      status,
      nativeOverlayActive: status?.isShowing ?? false,
      hydrated: true,
    });

    if (alwaysOn && mergedOnboarding) {
      const canDraw = await overlayBridge.canDrawOverlays();
      if (canDraw) {
        await get().enableSystemOverlay();
      }
    }
  },

  refreshStatus: async () => {
    const status = await overlayBridge.getStatus();
    set({
      status,
      nativeOverlayActive: status?.isShowing ?? false,
    });
  },

  enableSystemOverlay: async () => {
    const canDraw = await overlayBridge.canDrawOverlays();
    if (!canDraw) {
      await overlayBridge.requestOverlayPermission();
      return false;
    }
    await overlayBridge.showSystemOverlay();
    await get().refreshStatus();
    return true;
  },

  disableSystemOverlay: async () => {
    await overlayBridge.hideSystemOverlay();
    await get().refreshStatus();
  },

  setAlwaysOn: async value => {
    await overlayBridge.setAlwaysOn(value);
    set({ alwaysOn: value });
  },

  setShowInAppRadial: showInAppRadial => set({ showInAppRadial }),

  completeOnboarding: async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    set({ onboardingComplete: true });

    if (overlayBridge.isSupported) {
      await overlayBridge.setOnboardingComplete();
      if (env.overlayAlwaysOn) {
        await overlayBridge.setAlwaysOn(true);
        const canDraw = await overlayBridge.canDrawOverlays();
        if (canDraw) {
          await get().enableSystemOverlay();
        }
      }
      set({
        alwaysOn: env.overlayAlwaysOn || get().alwaysOn,
      });
    }
  },
}));
