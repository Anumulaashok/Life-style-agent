export type ActionKind =
  | 'app_switch'
  | 'task_create'
  | 'task_complete'
  | 'task_remove'
  | 'chat_user'
  | 'chat_assistant'
  | 'workflow'
  | 'overlay'
  | 'screen_view'
  | 'execution'
  | 'quick_action'
  | 'system';

export interface UserAction {
  id: string;
  kind: ActionKind;
  label: string;
  detail?: string;
  timestamp: number;
  metadata?: Record<string, string | number | boolean>;
}

export interface ActionMemorySummary {
  headline: string;
  bullets: string[];
  eventCount: number;
  windowMinutes: number;
  generatedAt: number;
}

export interface SuggestedAction {
  id: string;
  title: string;
  reason: string;
  prompt?: string;
  priority: 'high' | 'medium' | 'low';
}

export interface ActionMemorySnapshot {
  summary: ActionMemorySummary;
  suggestions: SuggestedAction[];
  recent: UserAction[];
}

export interface ActionMemoryStats {
  total: number;
  maxCapacity: number;
  byKind: Partial<Record<ActionKind, number>>;
  oldestAt: number | null;
  newestAt: number | null;
  storageKey: string;
}
