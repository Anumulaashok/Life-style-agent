import { useCallback, useEffect } from 'react';

import { codingCopilot } from '../copilot/CodingCopilotEngine';
import { productivityLoopEngine } from '../productivity/ProductivityLoopEngine';
import {
  scheduleOverlayIntelligenceUpdate,
  scheduleOverlayWidgetUpdate,
} from '../services/overlayUpdateCoordinator';
import { useContextStore } from '../store/contextStore';
import { useExecutionStore } from '../store/executionStore';
import { useOverlayStore } from '../store/overlayStore';
import { useTaskStore } from '../store/taskStore';
import { useAdaptiveStore } from '../store/adaptiveStore';

export function useExecutionAssistant() {
  const hydrate = useExecutionStore(s => s.hydrate);
  const snapshot = useContextStore(s => s.snapshot);
  const tasks = useTaskStore(s => s.tasks);
  const nativeOverlayActive = useOverlayStore(s => s.nativeOverlayActive);
  const onboardingComplete = useOverlayStore(s => s.onboardingComplete);
  const adaptiveSnapshot = useAdaptiveStore(s => s.snapshot);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    const interval = setInterval(() => {
      productivityLoopEngine.tick();
    }, 45_000);
    return () => clearInterval(interval);
  }, []);

  const syncOverlayWidgets = useCallback(() => {
    if (!onboardingComplete || !nativeOverlayActive) return;

    const fg = snapshot?.foregroundApp;
    const remaining = tasks.filter(t => !t.completed).length;
    const mode =
      fg?.category === 'development'
        ? 'coding'
        : fg?.category === 'communication'
          ? 'meeting'
          : 'focus';

    scheduleOverlayWidgetUpdate({
      focusMinutes: 0,
      tasksRemaining: remaining,
      mode,
      expanded: false,
    });

    const score = adaptiveSnapshot?.productivityScore ?? 50;
    const mood =
      (adaptiveSnapshot?.burnoutRisk ?? 0) > 0.6
        ? 'stressed'
        : score >= 70
          ? 'flow'
          : 'calm';

    scheduleOverlayIntelligenceUpdate({ productivityScore: score, mood });
  }, [
    snapshot?.foregroundApp,
    tasks,
    adaptiveSnapshot,
    onboardingComplete,
    nativeOverlayActive,
  ]);

  useEffect(() => {
    syncOverlayWidgets();
  }, [syncOverlayWidgets]);

  const evaluateCoding = useCallback(async () => {
    const fg = snapshot?.foregroundApp;
    return codingCopilot.evaluate(fg?.packageName, fg?.appName);
  }, [snapshot?.foregroundApp]);

  return {
    evaluateCoding,
    nativeOverlayActive,
  };
}
