export type SpecialistAgentId =
  | 'productivity'
  | 'communication'
  | 'scheduling'
  | 'coding'
  | 'research'
  | 'health';

export type ActionRisk = 'low' | 'medium' | 'high';

export type ActionStatus =
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'executed'
  | 'failed'
  | 'undone';

export interface AgentAction {
  id: string;
  agentId: SpecialistAgentId;
  toolName: string;
  title: string;
  description: string;
  payload: Record<string, unknown>;
  risk: ActionRisk;
  status: ActionStatus;
  createdAt: number;
  resolvedAt?: number;
  editedPayload?: Record<string, unknown>;
  result?: string;
}

export interface RoutedTask {
  agentId: SpecialistAgentId;
  confidence: number;
  reason: string;
}

export interface WorkflowRun {
  id: string;
  workflowId: string;
  status: 'running' | 'completed' | 'failed';
  startedAt: number;
  completedAt?: number;
  steps: Array<{ id: string; label: string; status: string }>;
}

export interface AutoApprovalPreferences {
  lowRisk: boolean;
  mediumRisk: boolean;
  tools: string[];
}
