import { memoryGraph } from '../memory/MemoryGraph';
import type { AgentToolDefinition } from './types';

export const recallMemoryTool: AgentToolDefinition = {
  name: 'recall_memory',
  description: 'Recall goals, habits, and patterns from memory graph',
  risk: 'low',
  requiresApproval: false,
  async execute(args) {
    const query = String(args.query ?? '');
    const results = memoryGraph.query(query);
    return {
      success: true,
      message: results.summary,
      data: { nodes: results.nodes.map(n => ({ id: n.id, label: n.label, type: n.type })) },
    };
  },
};

export const storeGoalTool: AgentToolDefinition = {
  name: 'store_goal',
  description: 'Store a user goal in long-term memory',
  risk: 'low',
  requiresApproval: false,
  async execute(args) {
    const title = String(args.title ?? 'Goal');
    const node = memoryGraph.addGoal(title, String(args.description ?? ''));
    return { success: true, message: `Goal stored: ${title}`, data: { nodeId: node.id } };
  },
};
