import type { ContextSnapshot, ProactiveSuggestion } from '../types';
import { createId } from '../../ai/utils/id';
import { ProductivityAnalyzer } from '../analyzers/ProductivityAnalyzer';
import { NotificationAnalyzer } from '../analyzers/NotificationAnalyzer';
import { AppClassifier } from '../classifiers/AppClassifier';

export class RecommendationEngine {
  static generate(snapshot: ContextSnapshot): ProactiveSuggestion[] {
    const suggestions: ProactiveSuggestion[] = [];
    const now = Date.now();
    const analysis = ProductivityAnalyzer.analyze(snapshot);
    const fg = snapshot.foregroundApp;

    if (fg?.packageName.includes('youtube')) {
      suggestions.push({
        id: createId('proactive'),
        type: 'contextual_quip',
        priority: 'medium',
        title: `${fg.appName}`,
        message: 'Research mode or procrastination mode? 👀',
        actionLabel: 'Focus mode',
        actionId: 'focus_mode',
        createdAt: now,
        expiresAt: now + 10 * 60 * 1000,
        contextReason: 'youtube_detected',
      });
    }

    if (analysis.sessionInsight.message) {
      suggestions.push({
        id: createId('proactive'),
        type: analysis.sessionInsight.isExcessiveDistraction
          ? 'distraction_warning'
          : 'break_reminder',
        priority: analysis.sessionInsight.isExcessiveDistraction
          ? 'high'
          : 'medium',
        title: fg?.appName ?? 'Session check-in',
        message: analysis.sessionInsight.message,
        actionLabel: analysis.sessionInsight.isExcessiveDistraction
          ? 'Refocus'
          : 'Take break',
        actionId: analysis.sessionInsight.isExcessiveDistraction
          ? 'focus_mode'
          : 'break_ack',
        createdAt: now,
        expiresAt: now + 12 * 60 * 1000,
        contextReason: 'session_duration',
      });
    }

    if (analysis.scrollInsight.message && analysis.scrollInsight.isExcessiveScrolling) {
      suggestions.push({
        id: createId('proactive'),
        type: 'distraction_warning',
        priority: 'medium',
        title: 'Scroll check',
        message: analysis.scrollInsight.message,
        actionLabel: 'Focus mode',
        actionId: 'focus_mode',
        createdAt: now,
        expiresAt: now + 8 * 60 * 1000,
        contextReason: 'excessive_scrolling',
      });
    }

    if (
      fg &&
      AppClassifier.isWork(fg.category) &&
      fg.sessionDurationMs > 50 * 60 * 1000
    ) {
      suggestions.push({
        id: createId('proactive'),
        type: 'break_reminder',
        priority: 'low',
        title: 'Coding marathon',
        message:
          'Long coding session detected. Time to stretch before your back submits a resignation letter.',
        createdAt: now,
        expiresAt: now + 20 * 60 * 1000,
        contextReason: 'long_work_session',
      });
    }

    if (analysis.state === 'distracted' && analysis.focusScore < 50) {
      suggestions.push({
        id: createId('proactive'),
        type: 'focus_mode',
        priority: 'high',
        title: 'Focus mode?',
        message:
          'Distraction pattern detected. Want a 25-minute focus sprint?',
        actionLabel: 'Start focus',
        actionId: 'focus_mode',
        createdAt: now,
        expiresAt: now + 15 * 60 * 1000,
        contextReason: 'low_focus_score',
      });
    }

    const notifDigest = NotificationAnalyzer.analyze(
      snapshot.recentNotifications ?? [],
    );
    suggestions.push(...NotificationAnalyzer.toSuggestions(notifDigest));

    return dedupeSuggestions(suggestions).slice(0, 4);
  }
}

function dedupeSuggestions(items: ProactiveSuggestion[]): ProactiveSuggestion[] {
  const seen = new Set<string>();
  return items.filter(s => {
    const key = `${s.type}-${s.contextReason}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
