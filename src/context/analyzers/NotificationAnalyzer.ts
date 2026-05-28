import type { NotificationContext, ProactiveSuggestion } from '../types';
import { createId } from '../../ai/utils/id';

export interface NotificationDigest {
  important: NotificationContext[];
  pendingReplies: NotificationContext[];
  ignoredImportant: NotificationContext[];
  summary: string;
}

const COMMUNICATION_PACKAGES = ['slack', 'whatsapp', 'messaging', 'telegram', 'discord'];

export class NotificationAnalyzer {
  static analyze(notifications: NotificationContext[]): NotificationDigest {
    const important = notifications.filter(
      n => n.importance === 'high' || n.importance === 'default',
    );

    const pendingReplies = notifications.filter(n =>
      COMMUNICATION_PACKAGES.some(p => n.packageName.includes(p)),
    );

    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    const ignoredImportant = important.filter(
      n => n.timestamp < oneHourAgo && n.importance === 'high',
    );

    const summaryParts: string[] = [];
    if (pendingReplies.length > 0) {
      summaryParts.push(`${pendingReplies.length} apps may need replies`);
    }
    if (ignoredImportant.length > 0) {
      summaryParts.push(`${ignoredImportant.length} important alerts waiting`);
    }

    return {
      important: important.slice(0, 10),
      pendingReplies: pendingReplies.slice(0, 8),
      ignoredImportant: ignoredImportant.slice(0, 5),
      summary: summaryParts.join(' · ') || 'Notification inbox looks calm',
    };
  }

  static toSuggestions(digest: NotificationDigest): ProactiveSuggestion[] {
    const suggestions: ProactiveSuggestion[] = [];
    const now = Date.now();

    if (digest.pendingReplies.length > 0) {
      const slack = digest.pendingReplies.find(n =>
        n.packageName.includes('slack'),
      );
      suggestions.push({
        id: createId('proactive'),
        type: 'notification_digest',
        priority: 'medium',
        title: 'Pending replies',
        message: slack
          ? 'You have pending Slack messages. Batch-reply in 5 min?'
          : 'You have pending replies across messaging apps.',
        actionLabel: 'Open assistant',
        actionId: 'open_panel',
        createdAt: now,
        expiresAt: now + 15 * 60 * 1000,
        contextReason: 'communication_notifications',
      });
    }

    if (digest.ignoredImportant.length > 0) {
      suggestions.push({
        id: createId('proactive'),
        type: 'priority_nudge',
        priority: 'high',
        title: 'Missed important alerts',
        message: `${digest.ignoredImportant.length} important notifications may need attention.`,
        createdAt: now,
        expiresAt: now + 30 * 60 * 1000,
        contextReason: 'ignored_important',
      });
    }

    return suggestions;
  }
}
