import type { AppCategory } from '../context/types';
import type { OverlayActionId } from './types';

export interface ContextualShortcut {
  id: OverlayActionId;
  label: string;
  emoji: string;
  prompt: string;
}

const CODING_PACKAGES = [
  'com.android.vending',
  'com.google.android.apps.docs',
  'org.mozilla.firefox',
  'com.android.chrome',
  'com.termux',
  'com.github.android',
];

const SLACK_PACKAGES = ['com.Slack', 'com.slack'];

export function getContextualShortcuts(
  packageName?: string,
  category?: AppCategory,
): ContextualShortcut[] {
  const pkg = packageName ?? '';
  const cat = category ?? 'other';

  if (cat === 'development' || CODING_PACKAGES.some(p => pkg.includes(p))) {
    return [
      {
        id: 'coding',
        label: 'Explain Error',
        emoji: '🐛',
        prompt: 'Explain this error and suggest a fix',
      },
      {
        id: 'coding',
        label: 'Stack Trace',
        emoji: '📚',
        prompt: 'Summarize this stack trace in plain language',
      },
      {
        id: 'quick_task',
        label: 'Code TODOs',
        emoji: '✅',
        prompt: 'Generate TODOs from this coding context',
      },
    ];
  }

  if (SLACK_PACKAGES.some(p => pkg.includes(p)) || cat === 'communication') {
    return [
      {
        id: 'summarize_notifications',
        label: 'Draft Reply',
        emoji: '💬',
        prompt: 'Draft a concise professional reply',
      },
      {
        id: 'summarize_notifications',
        label: 'Summarize Chat',
        emoji: '📬',
        prompt: 'Summarize this conversation thread',
      },
    ];
  }

  if (cat === 'distraction' || pkg.includes('browser') || pkg.includes('chrome')) {
    return [
      {
        id: 'screenshot_analyze',
        label: 'Summarize Article',
        emoji: '📰',
        prompt: 'Summarize the article content on screen',
      },
      {
        id: 'notes',
        label: 'Research Note',
        emoji: '📝',
        prompt: 'Save research notes from this page',
      },
    ];
  }

  return [
    {
      id: 'plan_day',
      label: 'Plan Day',
      emoji: '📅',
      prompt: 'Plan my day based on current context',
    },
    {
      id: 'focus',
      label: 'Focus Mode',
      emoji: '🎯',
      prompt: 'Start a focus session',
    },
  ];
}
