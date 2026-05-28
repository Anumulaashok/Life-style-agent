import type { ExecutionPlan, ExecutionPlanStep } from '../planner/types';

export type ExecutionRunStatus =
  | 'pending'
  | 'simulating'
  | 'awaiting_approval'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface ExecutionRun {
  id: string;
  planId: string;
  plan: ExecutionPlan;
  status: ExecutionRunStatus;
  currentStepIndex: number;
  approvedStepIds: string[];
  startedAt: number;
  completedAt?: number;
  error?: string;
  results: Array<{ stepId: string; success: boolean; detail: string }>;
}

export interface RecordedWorkflowStep {
  id: string;
  label: string;
  action: ExecutionPlanStep;
  timestamp: number;
}

export interface RecordedWorkflow {
  id: string;
  name: string;
  description?: string;
  steps: RecordedWorkflowStep[];
  createdAt: number;
  lastPlayedAt?: number;
  playCount: number;
}
