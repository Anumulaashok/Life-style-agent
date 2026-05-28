import type { ContextMemoryProfile, ContextSnapshot } from '../types';
import { ForegroundAppDetector } from '../detectors/ForegroundAppDetector';

export interface FocusPatternResult {
  focusScore: number;
  distractionMinutes: number;
  workMinutes: number;
  topDistraction?: string;
}

export class FocusPatternAnalyzer {
  static computeDailyScore(snapshot: ContextSnapshot): FocusPatternResult {
    const { workMs, distractionMs } =
      ForegroundAppDetector.getWorkVsDistractionRatio(snapshot);

    const total = workMs + distractionMs + 1;
    const focusScore = Math.round((workMs / total) * 100);

    const topDistraction = [...(snapshot.usageToday ?? [])]
      .filter(u => u.category === 'distraction' || u.totalMs > 0)
      .sort((a, b) => b.totalMs - a.totalMs)[0];

    return {
      focusScore: Math.min(100, Math.max(0, focusScore)),
      distractionMinutes: Math.round(distractionMs / 60_000),
      workMinutes: Math.round(workMs / 60_000),
      topDistraction: topDistraction?.packageName,
    };
  }

  static updateMemoryProfile(
    profile: ContextMemoryProfile,
    snapshot: ContextSnapshot,
  ): ContextMemoryProfile {
    const fg = snapshot.foregroundApp;
    if (fg) {
      const key = fg.category;
      profile.workPatterns[key] = (profile.workPatterns[key] ?? 0) + 1;
      if (fg.category === 'distraction') {
        profile.distractionTrends[fg.appName] =
          (profile.distractionTrends[fg.appName] ?? 0) + 1;
      }
    }

    const hour = new Date().getHours();
    if (!profile.productiveHours.includes(hour)) {
      const { workMs, distractionMs } =
        ForegroundAppDetector.getWorkVsDistractionRatio(snapshot);
      if (workMs > distractionMs) {
        profile.productiveHours.push(hour);
      }
    }

    profile.lastUpdated = Date.now();
    return profile;
  }
}
