import { PermissionsAndroid, Platform } from 'react-native';

import type { PermissionsStatus } from '../context/types';
import { contextBridge } from '../services/contextBridge';
import { overlayBridge } from '../services/overlayBridge';

export type PermissionStepId =
  | 'overlay'
  | 'accessibility'
  | 'usage'
  | 'notifications'
  | 'battery'
  | 'post_notifications';

export interface PermissionStep {
  id: PermissionStepId;
  title: string;
  body: string;
  emoji: string;
  required: boolean;
}

export const PERMISSION_STEPS: PermissionStep[] = [
  {
    id: 'overlay',
    title: 'Display over other apps',
    body: 'Shows the LifePilot AI bubble on top of any app.',
    emoji: '🔮',
    required: true,
  },
  {
    id: 'accessibility',
    title: 'Accessibility service',
    body: 'Detects foreground apps and powers smart automation.',
    emoji: '♿',
    required: true,
  },
  {
    id: 'usage',
    title: 'Usage access',
    body: 'Tracks focus time and distraction patterns on-device.',
    emoji: '📊',
    required: true,
  },
  {
    id: 'notifications',
    title: 'Notification access',
    body: 'Summarizes alerts and surfaces reply suggestions.',
    emoji: '🔔',
    required: false,
  },
  {
    id: 'post_notifications',
    title: 'App notifications',
    body: 'Allows the overlay service to stay active reliably.',
    emoji: '📣',
    required: false,
  },
  {
    id: 'battery',
    title: 'Battery optimization',
    body: 'Keeps LifePilot responsive in the background.',
    emoji: '🔋',
    required: false,
  },
];

export interface PermissionCheckState {
  context: PermissionsStatus;
  overlay: boolean;
  battery: boolean;
  postNotifications: boolean;
}

export async function gatherPermissionState(): Promise<PermissionCheckState> {
  const [context, overlay, battery] = await Promise.all([
    contextBridge.getPermissionsStatus(),
    overlayBridge.canDrawOverlays(),
    overlayBridge.isBatteryOptimizationIgnored(),
  ]);

  let postNotifications = true;
  if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
    postNotifications = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  }

  return { context, overlay, battery, postNotifications };
}

export function isStepGranted(
  stepId: PermissionStepId,
  state: PermissionCheckState,
): boolean {
  switch (stepId) {
    case 'overlay':
      return state.overlay;
    case 'accessibility':
      return state.context.accessibility;
    case 'usage':
      return state.context.usageStats;
    case 'notifications':
      return state.context.notificationListener;
    case 'battery':
      return state.battery;
    case 'post_notifications':
      return state.postNotifications;
    default:
      return false;
  }
}

export async function requestPermissionStep(stepId: PermissionStepId): Promise<void> {
  switch (stepId) {
    case 'overlay':
      await overlayBridge.requestOverlayPermission();
      break;
    case 'accessibility':
      contextBridge.openAccessibilitySettings();
      break;
    case 'usage':
      contextBridge.openUsageAccessSettings();
      break;
    case 'notifications':
      contextBridge.openNotificationListenerSettings();
      break;
    case 'battery':
      await overlayBridge.requestBatteryOptimizationExemption();
      break;
    case 'post_notifications':
      if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
        await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );
      }
      break;
    default:
      break;
  }
}

export function countGranted(
  steps: PermissionStep[],
  state: PermissionCheckState,
): number {
  return steps.filter(s => isStepGranted(s.id, state)).length;
}

export function requiredStepsMet(
  steps: PermissionStep[],
  state: PermissionCheckState,
): boolean {
  return steps
    .filter(s => s.required)
    .every(s => isStepGranted(s.id, state));
}
