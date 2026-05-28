export type OverlayActionId =
  | 'ai_chat'
  | 'voice'
  | 'summarize'
  | 'explain'
  | 'reply'
  | 'translate'
  | 'quick_task'
  | 'remind_later'
  | 'roast'
  | 'plan_day'
  | 'focus'
  | 'summarize_notifications'
  | 'screenshot_analyze'
  | 'coding'
  | 'memory'
  | 'notes';

export interface OverlayActionEvent {
  actionId: OverlayActionId;
  source: string;
  timestamp: number;
}

export interface OverlayStatus {
  isShowing: boolean;
  isRadialOpen: boolean;
  isPanelOpen: boolean;
  privacyPaused: boolean;
  alwaysOn: boolean;
  enabled: boolean;
}

export interface RadialActionItem {
  id: OverlayActionId;
  label: string;
  emoji: string;
  prompt?: string;
}
