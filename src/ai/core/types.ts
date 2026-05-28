import type { AIMessage } from '../../services/ai/types';

export type AgentId = 'assistant' | 'task' | 'coach' | 'planner';

export interface AgentContext {
  userId?: string;
  conversationHistory: AIMessage[];
  memorySnapshot?: string;
  metadata?: Record<string, unknown>;
}

export interface AgentRunInput {
  prompt: string;
  context: AgentContext;
  stream?: boolean;
}

export interface AgentRunOutput {
  text: string;
  agentId: AgentId;
  metadata?: Record<string, unknown>;
}

export interface AgentTool {
  name: string;
  description: string;
  execute: (args: Record<string, unknown>) => Promise<string>;
}
