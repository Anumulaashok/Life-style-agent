import type { RadialActionItem } from './types';

/** Mirrors native quick-action wheel (voice = long-press on companion). */
export const RADIAL_ACTIONS: RadialActionItem[] = [
  {
    id: 'summarize',
    label: 'Summarize',
    emoji: '📋',
    prompt: 'Summarize what is on my screen right now in 3 bullet points',
  },
  {
    id: 'explain',
    label: 'Explain',
    emoji: '💡',
    prompt: 'Explain this content simply, like I am in a hurry',
  },
  {
    id: 'reply',
    label: 'Reply',
    emoji: '💬',
    prompt: 'Draft a friendly reply for this conversation',
  },
  {
    id: 'translate',
    label: 'Translate',
    emoji: '🌐',
    prompt: 'Translate the main text on screen to English',
  },
  {
    id: 'quick_task',
    label: 'Save task',
    emoji: '✅',
    prompt: 'Create a high-priority task from what I need right now',
  },
  {
    id: 'remind_later',
    label: 'Remind later',
    emoji: '⏰',
    prompt: 'Set a reminder for me about this in 2 hours',
  },
  {
    id: 'roast',
    label: 'Roast this',
    emoji: '😂',
    prompt: 'Roast what I am looking at — witty, light, one paragraph max',
  },
  {
    id: 'focus',
    label: 'Focus',
    emoji: '🎯',
    prompt: 'Start focus mode and block distractions for 25 minutes',
  },
  { id: 'ai_chat', label: 'AI Chat', emoji: '💬' },
  { id: 'voice', label: 'Voice', emoji: '🎙' },
  { id: 'plan_day', label: 'Plan Day', emoji: '📅', prompt: 'Plan my day with time blocks' },
  {
    id: 'summarize_notifications',
    label: 'Inbox',
    emoji: '📬',
    prompt: 'Summarize my recent notifications and suggest replies',
  },
  {
    id: 'screenshot_analyze',
    label: 'Analyze',
    emoji: '📸',
    prompt: 'Instantly analyze my screen with OCR and UI understanding',
  },
  { id: 'coding', label: 'Code', emoji: '💻', prompt: 'Help me with this coding context' },
  { id: 'memory', label: 'Memory', emoji: '🧠', prompt: 'Recall my goals and habits from memory' },
  { id: 'notes', label: 'Note', emoji: '📝', prompt: 'Capture a quick note from this thought' },
];
