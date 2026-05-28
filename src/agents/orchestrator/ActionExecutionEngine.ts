import type { AgentAction } from '../types';
import { toolRegistry } from '../../tools/registry';
import { useApprovalStore } from '../../store/approvalStore';
import { approvalManager } from './ApprovalManager';

class ActionExecutionEngine {
  async propose(
    agentId: AgentAction['agentId'],
    toolName: string,
    title: string,
    description: string,
    payload: Record<string, unknown>,
  ): Promise<AgentAction> {
    const tool = toolRegistry.get(toolName);
    const action = approvalManager.createAction({
      agentId,
      toolName,
      title,
      description,
      payload,
      risk: tool?.risk ?? 'medium',
    });

    if (approvalManager.shouldAutoApprove(action)) {
      return this.executeApproved(action);
    }

    void useApprovalStore.getState().enqueue(action);
    return action;
  }

  async executeApproved(action: AgentAction): Promise<AgentAction> {
    const payload = action.editedPayload ?? action.payload;
    const result = await toolRegistry.execute(action.toolName, payload);

    return {
      ...action,
      status: result.success ? 'executed' : 'failed',
      result: result.message,
    };
  }
}

export const actionEngine = new ActionExecutionEngine();
