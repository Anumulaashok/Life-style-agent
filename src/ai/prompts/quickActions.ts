export type QuickActionId =
  | 'plan_day'
  | 'summarize_tasks'
  | 'motivate'
  | 'focus_mode'
  | 'brain_dump';

export interface QuickActionDefinition {
  id: QuickActionId;
  label: string;
  emoji: string;
  prompt: string;
  agentHint?: 'assistant' | 'task' | 'planner';
}

export const QUICK_ACTIONS: QuickActionDefinition[] = [
  {
    id: 'plan_day',
    label: 'Plan My Day',
    emoji: '📅',
    prompt:
      'Plan my entire day for maximum productivity. Ask what you need, then propose a time-blocked schedule with breaks.',
    agentHint: 'planner',
  },
  {
    id: 'summarize_tasks',
    label: 'Summarize Tasks',
    emoji: '📋',
    prompt:
      'Summarize all my current tasks, priorities, and what I should tackle first. Be specific and actionable.',
  },
  {
    id: 'motivate',
    label: 'Motivate Me',
    emoji: '🔥',
    prompt:
      'Give me a short, punchy motivational boost. Funny, supportive, slightly sarcastic. Make me want to execute.',
  },
  {
    id: 'focus_mode',
    label: 'Focus Mode',
    emoji: '🎯',
    prompt:
      'Activate focus mode. Give me a 25-minute sprint plan, distraction rules, and a check-in message for when I finish.',
  },
  {
    id: 'brain_dump',
    label: 'Brain Dump',
    emoji: '🧠',
    prompt:
      'I am brain dumping. Help me capture everything on my mind, cluster into themes, and output a prioritized action list.',
    agentHint: 'task',
  },
];
