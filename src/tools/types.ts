import type { ActionRisk } from '../agents/types';

export interface ToolContext {
  userId?: string;
  localOnly?: boolean;
}

export interface ToolResult {
  success: boolean;
  message: string;
  data?: Record<string, unknown>;
}

export interface AgentToolDefinition {
  name: string;
  description: string;
  risk: ActionRisk;
  requiresApproval: boolean;
  execute: (
    args: Record<string, unknown>,
    context?: ToolContext,
  ) => Promise<ToolResult>;
}
