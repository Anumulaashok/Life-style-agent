export interface ProductivityTrend {
  period: 'daily' | 'weekly';
  focusScores: number[];
  workMinutes: number[];
  distractionMinutes: number[];
  trend: 'improving' | 'stable' | 'declining';
}

export interface BurnoutIndicator {
  level: 'none' | 'watch' | 'elevated' | 'critical';
  signals: string[];
  recommendation: string;
}

export interface DistractionTrigger {
  appCategory: string;
  frequency: number;
  avgSessionMinutes: number;
  suggestion: string;
}

export interface WorkLifeBalance {
  score: number;
  workRatio: number;
  healthRatio: number;
  personalRatio: number;
  insight: string;
}

export interface ConsistencyPattern {
  metric: string;
  streakDays: number;
  consistencyScore: number;
  note: string;
}

export interface WeeklyReport {
  id: string;
  weekStart: string;
  weekEnd: string;
  avgFocusScore: number;
  totalWorkMinutes: number;
  totalDistractionMinutes: number;
  topDistractions: DistractionTrigger[];
  burnout: BurnoutIndicator;
  balance: WorkLifeBalance;
  highlights: string[];
  improvements: string[];
  generatedAt: number;
}

export interface BehavioralInsight {
  id: string;
  category: 'productivity' | 'wellness' | 'focus' | 'habits';
  title: string;
  body: string;
  severity: 'info' | 'warning' | 'positive';
  timestamp: number;
}

export interface PerformanceSummary {
  period: string;
  focusScore: number;
  tasksCompleted: number;
  tasksTotal: number;
  automationRuns: number;
  agentActions: number;
  grade: 'A' | 'B' | 'C' | 'D';
  narrative: string;
}
