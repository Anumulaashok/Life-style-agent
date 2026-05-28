import { NativeModules, Platform } from 'react-native';

import type { UiNodeSnapshot, UiTreeDump } from './types';

interface AccessibilityAutomationNative {
  isAutomationReady: () => Promise<boolean>;
  isAutomationBlocked: () => Promise<boolean>;
  dumpUiTree: () => Promise<UiTreeDump>;
  findClickableByText: (text: string, partial: boolean) => Promise<UiNodeSnapshot[]>;
  clickByText: (text: string, partial: boolean) => Promise<boolean>;
  clickByViewId: (viewId: string) => Promise<boolean>;
  setText: (targetText: string, value: string) => Promise<boolean>;
  scrollForward: () => Promise<boolean>;
  performBack: () => Promise<boolean>;
  openApp: (packageName: string) => Promise<boolean>;
  getForegroundPackage: () => Promise<string | null>;
}

const NativeAutomation = NativeModules.AccessibilityAutomationModule as
  | AccessibilityAutomationNative
  | undefined;

export const accessibilityBridge = {
  isSupported: Platform.OS === 'android' && !!NativeAutomation,

  isReady: () => NativeAutomation?.isAutomationReady?.() ?? Promise.resolve(false),

  isBlocked: () => NativeAutomation?.isAutomationBlocked?.() ?? Promise.resolve(true),

  dumpUiTree: () =>
    NativeAutomation?.dumpUiTree?.() ??
    Promise.resolve({ success: false, error: 'unsupported' }),

  findClickableByText: (text: string, partial = true) =>
    NativeAutomation?.findClickableByText?.(text, partial) ?? Promise.resolve([]),

  clickByText: (text: string, partial = true) =>
    NativeAutomation?.clickByText?.(text, partial) ?? Promise.resolve(false),

  clickByViewId: (viewId: string) =>
    NativeAutomation?.clickByViewId?.(viewId) ?? Promise.resolve(false),

  setText: (target: string, value: string) =>
    NativeAutomation?.setText?.(target, value) ?? Promise.resolve(false),

  scrollForward: () => NativeAutomation?.scrollForward?.() ?? Promise.resolve(false),

  performBack: () => NativeAutomation?.performBack?.() ?? Promise.resolve(false),

  openApp: (packageName: string) =>
    NativeAutomation?.openApp?.(packageName) ?? Promise.resolve(false),

  getForegroundPackage: () =>
    NativeAutomation?.getForegroundPackage?.() ?? Promise.resolve(null),
};
