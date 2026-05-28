import { scheduleOverlayWidgetUpdate } from '../services/overlayUpdateCoordinator';
import { featureFlags } from '../platform/FeatureFlags';
import { useOverlayStore } from '../store/overlayStore';
import { useTaskStore } from '../store/taskStore';
import { relationshipEngine } from '../relationship/RelationshipEngine';

/** Updates widget dock only — mini panel content is set when user opens it. */
export class OverlayMiniOS {
  refresh(): void {
    if (!featureFlags.isEnabled('overlayMiniDashboard')) {
      return;
    }

    const { onboardingComplete, nativeOverlayActive } = useOverlayStore.getState();
    if (!onboardingComplete || !nativeOverlayActive) {
      return;
    }

    const tasks = useTaskStore.getState().tasks;
    const remaining = tasks.filter(t => !t.completed).length;
    const profile = relationshipEngine.getProfile();

    scheduleOverlayWidgetUpdate({
      focusMinutes: 25,
      tasksRemaining: remaining,
      mode: profile.mode,
      expanded: true,
    });
  }
}

export const overlayMiniOS = new OverlayMiniOS();
