export interface UserRoutine {
  id: string;
  label: string;
  hourOfDay: number;
  dayOfWeek: number[];
  confidence: number;
  lastSeenAt: number;
  occurrences: number;
}

export interface LearnedPattern {
  id: string;
  type: 'app_switch' | 'focus_window' | 'distraction' | 'workflow' | 'coding';
  label: string;
  metadata: Record<string, unknown>;
  strength: number;
  firstSeenAt: number;
  lastSeenAt: number;
}

export interface LearningProfile {
  routines: UserRoutine[];
  patterns: LearnedPattern[];
  productiveHours: number[];
  distractionApps: string[];
  updatedAt: number;
}
