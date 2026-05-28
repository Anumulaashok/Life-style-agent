import type { ContextSnapshot, DailyInsight, ProductivityState } from '../types';
import { ActivityClassifier } from '../classifiers/ActivityClassifier';
import { SessionDetector } from '../detectors/SessionDetector';
import { ScrollDetector } from '../detectors/ScrollDetector';
import { FocusPatternAnalyzer } from './FocusPatternAnalyzer';

export interface ProductivityAnalysis {
  state: ProductivityState;
  focusScore: number;
  sessionInsight: ReturnType<typeof SessionDetector.analyze>;
  scrollInsight: ReturnType<typeof ScrollDetector.analyze>;
  dailyInsight: Partial<DailyInsight>;
}

export class ProductivityAnalyzer {
  static analyze(snapshot: ContextSnapshot): ProductivityAnalysis {
    const state = ActivityClassifier.fromSnapshot(snapshot);
    const sessionInsight = SessionDetector.analyze(snapshot.foregroundApp);
    const scrollInsight = ScrollDetector.analyze(snapshot.foregroundApp);
    const scores = FocusPatternAnalyzer.computeDailyScore(snapshot);

    const date = new Date().toISOString().slice(0, 10);

    return {
      state,
      focusScore: scores.focusScore,
      sessionInsight,
      scrollInsight,
      dailyInsight: {
        date,
        focusScore: scores.focusScore,
        distractionMinutes: scores.distractionMinutes,
        workMinutes: scores.workMinutes,
        topDistraction: scores.topDistraction,
        summary: ProductivityAnalyzer.buildSummary(state, scores, sessionInsight),
      },
    };
  }

  private static buildSummary(
    state: ProductivityState,
    scores: ReturnType<typeof FocusPatternAnalyzer.computeDailyScore>,
    session: ReturnType<typeof SessionDetector.analyze>,
  ): string {
    if (session.message) {
      return session.message;
    }
    if (state === 'deep_focus') {
      return `Deep focus mode — ${scores.workMinutes}m of work today. Your graph is recovering. 📈`;
    }
    if (state === 'distracted') {
      return `${scores.distractionMinutes}m in distraction apps today. Refocus?`;
    }
    return `Focus score ${scores.focusScore}/100 — steady progress.`;
  }
}
