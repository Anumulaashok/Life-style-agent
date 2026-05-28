export type AppCategory =
  | 'work'
  | 'distraction'
  | 'communication'
  | 'development'
  | 'health'
  | 'productivity'
  | 'other';

export type ProductivityState =
  | 'deep_focus'
  | 'focused_work'
  | 'neutral'
  | 'distracted'
  | 'overwhelmed'
  | 'idle';

export type ActivityType =
  | 'focused_work'
  | 'browsing'
  | 'scrolling'
  | 'still'
  | 'moving'
  | 'unknown';

export type SuggestionPriority = 'low' | 'medium' | 'high' | 'urgent';

export type SuggestionType =
  | 'distraction_warning'
  | 'break_reminder'
  | 'focus_mode'
  | 'task_reminder'
  | 'notification_digest'
  | 'priority_nudge'
  | 'encouragement'
  | 'contextual_quip';

export interface ForegroundAppContext {
  packageName: string;
  appName: string;
  category: AppCategory;
  sessionDurationMs: number;
  scrollEventCount: number;
}

export interface UsageEntry {
  packageName: string;
  category: AppCategory;
  totalMs: number;
}

export interface NotificationContext {
  packageName: string;
  title: string;
  text: string;
  timestamp: number;
  category: AppCategory;
  importance: 'high' | 'default' | 'low' | string;
}

export interface ContextSnapshot {
  foregroundApp?: ForegroundAppContext;
  activityType: ActivityType;
  usageToday: UsageEntry[];
  recentNotifications: NotificationContext[];
  localOnlyProcessing: boolean;
  monitoringEnabled: boolean;
  reason?: string;
  timestamp?: number;
}

export interface ProactiveSuggestion {
  id: string;
  type: SuggestionType;
  priority: SuggestionPriority;
  title: string;
  message: string;
  actionLabel?: string;
  actionId?: string;
  createdAt: number;
  expiresAt: number;
  contextReason: string;
}

export interface DailyInsight {
  id: string;
  date: string;
  focusScore: number;
  distractionMinutes: number;
  workMinutes: number;
  topDistraction?: string;
  summary: string;
  productiveHours: string[];
}

export interface TimelineEvent {
  id: string;
  timestamp: number;
  label: string;
  category: AppCategory | 'insight' | 'notification';
  detail?: string;
}

export interface ContextMemoryProfile {
  workPatterns: Record<string, number>;
  distractionTrends: Record<string, number>;
  productiveHours: number[];
  recurringBehaviors: string[];
  lastUpdated: number;
}

export interface PermissionsStatus {
  notificationListener: boolean;
  accessibility: boolean;
  usageStats: boolean;
}
