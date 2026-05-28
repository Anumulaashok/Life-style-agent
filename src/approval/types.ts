import type { ExecutionPlan, ExecutionPlanStep } from '../planner/types';
import type { ExecutionRun } from '../execution/types';

export type ApprovalMode =
  | 'manual'
  | 'assisted'
  | 'trusted_apps'
  | 'read_only';

export interface ExecutionPreview {
  id: string;
  planId: string;
  goal: string;
  summary: string;
  warnings: string[];
  steps: Array<ExecutionPlanStep & { selected: boolean }>;
  riskyCount: number;
  createdAt: number;
}

export interface PendingExecutionApproval {
  id: string;
  run: ExecutionRun;
  preview: ExecutionPreview;
  mode: ApprovalMode;
}
