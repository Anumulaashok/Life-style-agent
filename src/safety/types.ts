import type { ExecutionPlanStep } from '../planner/types';

export interface SafetyEvaluation {
  allowed: boolean;
  reason?: string;
  requiresManualApproval: boolean;
}

export interface AuditEntry {
  id: string;
  type: string;
  label: string;
  success: boolean;
  detail: string;
  risk: 'low' | 'medium' | 'high';
  timestamp: number;
  packageName?: string;
}

export interface SafetyConfig {
  readOnlyMode: boolean;
  bankingAutoDisable: boolean;
  maxHighRiskPerHour: number;
}
