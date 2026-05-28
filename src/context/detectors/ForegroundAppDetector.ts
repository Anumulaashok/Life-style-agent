import type { ContextSnapshot, ForegroundAppContext } from '../types';
import { AppClassifier } from '../classifiers/AppClassifier';

export class ForegroundAppDetector {
  static parse(snapshot: ContextSnapshot): ForegroundAppContext | undefined {
    if (!snapshot.foregroundApp?.packageName) {
      return undefined;
    }
    return AppClassifier.enrichForeground(snapshot.foregroundApp);
  }

  static getWorkVsDistractionRatio(snapshot: ContextSnapshot): {
    workMs: number;
    distractionMs: number;
  } {
    let workMs = 0;
    let distractionMs = 0;

    for (const entry of snapshot.usageToday ?? []) {
      const cat = AppClassifier.classify(entry.packageName, entry.category);
      if (AppClassifier.isDistraction(cat)) {
        distractionMs += entry.totalMs;
      } else if (AppClassifier.isWork(cat)) {
        workMs += entry.totalMs;
      }
    }

    return { workMs, distractionMs };
  }
}
