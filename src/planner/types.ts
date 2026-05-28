import type { AccessibilityActionStep } from '../accessibility/types';

export type PlanStepKind =
  | 'ai_task'
  | 'accessibility'
  | 'reminder'
  | 'note'
  | 'workflow';

export interface ExecutionPlanStep {
  id: string;
  kind: PlanStepKind;
  title: string;
  description: string;
  risk: 'low' | 'medium' | 'high';
  accessibility?: AccessibilityActionStep;
  payload?: Record<string, unknown>;
  optional?: boolean;
}

export interface ExecutionPlan {
  id: string;
  goal: string;
  summary: string;
  steps: ExecutionPlanStep[];
  estimatedMinutes: number;
  createdAt: number;
  simulated?: boolean;
}

export interface PlanSimulationResult {
  planId: string;
  feasible: boolean;
  warnings: string[];
  blockedSteps: string[];
}
