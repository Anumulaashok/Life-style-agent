export type PersonalityMode =
  | 'motivational'
  | 'strict_accountability'
  | 'chill_hacker'
  | 'executive_assistant';

export type StressLevel = 'low' | 'moderate' | 'high' | 'critical';

export interface EmotionalState {
  stressLevel: StressLevel;
  signals: string[];
  suggestedMode: PersonalityMode;
  encouragement?: string;
  celebration?: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlockedAt: number;
}

export interface RoutineNudge {
  id: string;
  type: 'hydration' | 'movement' | 'break' | 'sleep' | 'mindfulness';
  message: string;
  priority: 'low' | 'medium' | 'high';
}
