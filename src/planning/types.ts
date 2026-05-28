export type EnergyLevel = 'peak' | 'normal' | 'low' | 'recovery';

export type PlanBlockType = 'deep_work' | 'shallow_work' | 'break' | 'meeting' | 'personal';

export interface PlanBlock {
  id: string;
  title: string;
  type: PlanBlockType;
  startTime: string;
  endTime: string;
  taskId?: string;
  priority: 'high' | 'medium' | 'low';
  energyRequired: EnergyLevel;
  completed: boolean;
}

export interface DailyPlan {
  id: string;
  date: string;
  blocks: PlanBlock[];
  focusWindows: { start: string; end: string }[];
  workloadScore: number;
  balanceScore: number;
  summary: string;
  updatedAt: number;
}

export interface WorkloadForecast {
  date: string;
  estimatedMinutes: number;
  taskCount: number;
  riskLevel: 'low' | 'medium' | 'high';
  recommendation: string;
}

export interface ReprioritizationResult {
  moved: { taskId: string; fromOrder: number; toOrder: number }[];
  rescheduled: { taskId: string; newDeadlineHint: string }[];
  reason: string;
}
