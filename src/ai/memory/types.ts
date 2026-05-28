import type { ChatMessage } from '../types';

export interface UserPreferences {
  preferredTone: 'chill' | 'balanced' | 'intense';
  userName?: string;
  focusHours?: { start: string; end: string };
}

export interface UserGoal {
  id: string;
  title: string;
  createdAt: number;
  status: 'active' | 'completed' | 'paused';
}

export interface RoutineMemory {
  id: string;
  label: string;
  schedule: string;
}

export interface BehavioralMemoryPlaceholder {
  id: string;
  pattern: string;
  lastObserved: number;
  note: string;
}

export interface ProductivityPattern {
  averageFocusMinutes?: number;
  commonDistractions?: string[];
  bestWorkHours?: string;
}

export interface MemorySnapshot {
  shortTermMessages: ChatMessage[];
  goals: UserGoal[];
  preferences: UserPreferences;
  routines: RoutineMemory[];
  behavioral: BehavioralMemoryPlaceholder[];
  productivity: ProductivityPattern;
  lastUpdated: number;
}

export const MEMORY_STORAGE_KEYS = {
  snapshot: '@lifepilot/memory/snapshot',
  messages: '@lifepilot/memory/messages',
  tasks: '@lifepilot/memory/tasks',
  preferences: '@lifepilot/memory/preferences',
} as const;
