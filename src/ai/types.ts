export type AssistantMood = 'supportive' | 'playful' | 'focused' | 'sassy';

export type ChatRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: number;
  isStreaming?: boolean;
  error?: boolean;
}

export interface PersonalityMessage {
  text: string;
  mood: AssistantMood;
}

export interface QuickSuggestion {
  id: string;
  label: string;
  prompt: string;
}
