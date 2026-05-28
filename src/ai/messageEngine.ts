import { personalityMessages } from './personalityMessages';
import { ChatMessage, PersonalityMessage } from './types';

let messageCounter = 0;

export function createId(prefix: string): string {
  messageCounter += 1;
  return `${prefix}-${Date.now()}-${messageCounter}`;
}

export function getRandomPersonalityMessage(): PersonalityMessage {
  const index = Math.floor(Math.random() * personalityMessages.length);
  return personalityMessages[index];
}

export function createAssistantMessage(content: string): ChatMessage {
  return {
    id: createId('assistant'),
    role: 'assistant',
    content,
    timestamp: Date.now(),
  };
}

export function createUserMessage(content: string): ChatMessage {
  return {
    id: createId('user'),
    role: 'user',
    content,
    timestamp: Date.now(),
  };
}

export function generateAssistantReply(userInput: string): string {
  const normalized = userInput.toLowerCase();

  if (normalized.includes('focus')) {
    return 'Locking in focus mode. I will nudge you if you drift. 🎯';
  }
  if (normalized.includes('task') || normalized.includes('todo')) {
    return 'Drop your tasks — I will help you rank them by impact.';
  }
  if (normalized.includes('tired') || normalized.includes('burnout')) {
    return 'Rest is productive. Take a 5-minute reset, then one small win.';
  }

  const fallback = [
    'On it. What is the one outcome that matters most right now?',
    'Copy that. Want me to break this into 3 actionable steps?',
    'I am here. Tell me the blocker and we will crush it.',
  ];

  return fallback[Math.floor(Math.random() * fallback.length)];
}
