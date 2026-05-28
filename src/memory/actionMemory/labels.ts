import type { ActionKind } from './types';

export const ACTION_KIND_LABELS: Record<ActionKind, string> = {
  app_switch: 'App switch',
  task_create: 'Task added',
  task_complete: 'Task done',
  task_remove: 'Task removed',
  chat_user: 'You said',
  chat_assistant: 'AI replied',
  workflow: 'Workflow',
  overlay: 'Overlay',
  screen_view: 'Screen',
  execution: 'Automation',
  quick_action: 'Quick action',
  system: 'System',
};

export function formatActionKind(kind: ActionKind): string {
  return ACTION_KIND_LABELS[kind] ?? kind;
}
