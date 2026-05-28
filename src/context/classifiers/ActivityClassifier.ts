import type {
  ActivityType,
  ContextSnapshot,
  ForegroundAppContext,
  ProductivityState,
} from '../types';
import { AppClassifier } from './AppClassifier';

export class ActivityClassifier {
  static classifyProductivityState(
    foreground?: ForegroundAppContext,
    activityType?: ActivityType,
    scrollCount = 0,
  ): ProductivityState {
    if (!foreground) {
      return 'idle';
    }

    const category = foreground.category;

    if (AppClassifier.isDistraction(category)) {
      if (scrollCount > 40 || activityType === 'scrolling') {
        return 'distracted';
      }
      return 'distracted';
    }

    if (
      AppClassifier.isWork(category) &&
      foreground.sessionDurationMs > 20 * 60 * 1000
    ) {
      return 'deep_focus';
    }

    if (AppClassifier.isWork(category)) {
      return 'focused_work';
    }

    if (scrollCount > 60) {
      return 'distracted';
    }

    return 'neutral';
  }

  static fromSnapshot(snapshot: ContextSnapshot): ProductivityState {
    return ActivityClassifier.classifyProductivityState(
      snapshot.foregroundApp,
      snapshot.activityType,
      snapshot.foregroundApp?.scrollEventCount ?? 0,
    );
  }
}
