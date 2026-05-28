import { useCallback, useEffect, useRef } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';

import { routeOverlayAction } from '../overlay/OverlayActionRouter';
import type { OverlayActionId } from '../overlay/types';
import { overlayBridge, overlayEventEmitter } from '../services/overlayBridge';
import { useAssistantStore } from '../store/assistantStore';
import { env } from '../config/env';
import { useOverlayStore } from '../store/overlayStore';

/**
 * Manages system-wide native overlay lifecycle and action routing.
 */
export function useOverlayController() {
  const alwaysOn = useOverlayStore(s => s.alwaysOn);
  const onboardingComplete = useOverlayStore(s => s.onboardingComplete);
  const hydrate = useOverlayStore(s => s.hydrate);
  const refreshStatus = useOverlayStore(s => s.refreshStatus);
  const enableSystemOverlay = useOverlayStore(s => s.enableSystemOverlay);

  const mounted = useRef(true);
  const didHydrateRef = useRef(false);

  const shouldKeepOverlayVisible = (): boolean =>
    env.overlayAlwaysOn || useOverlayStore.getState().alwaysOn;

  const ensureSystemOverlay = useCallback(async (): Promise<void> => {
    if (!shouldKeepOverlayVisible()) return;
    const canDraw = await overlayBridge.canDrawOverlays();
    if (!canDraw) return;
    if (env.overlayAlwaysOn) {
      await overlayBridge.setAlwaysOn(true);
      useOverlayStore.setState({ alwaysOn: true });
    }
    if (!useOverlayStore.getState().nativeOverlayActive) {
      await enableSystemOverlay();
    }
  }, [enableSystemOverlay]);

  useEffect(() => {
    if (
      Platform.OS !== 'android' ||
      !overlayBridge.isSupported ||
      !onboardingComplete
    ) {
      return;
    }

    if (!didHydrateRef.current) {
      didHydrateRef.current = true;
      void hydrate();
    }

    const setup = async () => {
      if (!onboardingComplete) return;

      const canDraw = await overlayBridge.canDrawOverlays();
      if (!canDraw) return;

      if (shouldKeepOverlayVisible()) {
        await overlayBridge.setAlwaysOn(true);
        useOverlayStore.setState({ alwaysOn: true });
        await enableSystemOverlay();
        return;
      }

      if (AppState.currentState !== 'active') {
        await overlayBridge.showSystemOverlay();
      }
    };

    void setup();

    const handleAppState = async (next: AppStateStatus) => {
      if (!mounted.current || !onboardingComplete) return;

      if (shouldKeepOverlayVisible()) {
        await ensureSystemOverlay();
        return;
      }

      const panelExpanded =
        useAssistantStore.getState().panelState === 'expanded';

      if (next === 'active') {
        await overlayBridge.hideSystemOverlay();
      } else if (!panelExpanded) {
        await overlayBridge.showSystemOverlay();
      }
      await refreshStatus();
    };

    const appSub = AppState.addEventListener('change', handleAppState);

    const actionSub = overlayEventEmitter?.addListener(
      'overlayAction',
      (event: { actionId: string }) => {
        void routeOverlayAction(event.actionId as OverlayActionId);
      },
    );

    const pollPending = setInterval(() => {
      void overlayBridge.consumePendingAction().then(action => {
        if (action) {
          void routeOverlayAction(action as OverlayActionId);
        }
      });
    }, 1500);

    return () => {
      mounted.current = false;
      appSub.remove();
      actionSub?.remove();
      clearInterval(pollPending);
      if (!shouldKeepOverlayVisible()) {
        void overlayBridge.hideSystemOverlay();
      }
    };
  }, [
    hydrate,
    refreshStatus,
    enableSystemOverlay,
    alwaysOn,
    onboardingComplete,
    ensureSystemOverlay,
  ]);
}
