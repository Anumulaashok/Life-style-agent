import { createId } from '../../ai/utils/id';
import type { AgentAction, AutoApprovalPreferences } from '../types';
import { toolRegistry } from '../../tools/registry';

const DEFAULT_PREFS: AutoApprovalPreferences = {
  lowRisk: true,
  mediumRisk: false,
  tools: ['create_task', 'create_note', 'list_tasks', 'summarize_notifications'],
};

class ApprovalManager {
  private prefs: AutoApprovalPreferences = { ...DEFAULT_PREFS };

  setPreferences(prefs: Partial<AutoApprovalPreferences>): void {
    this.prefs = { ...this.prefs, ...prefs };
  }

  getPreferences(): AutoApprovalPreferences {
    return { ...this.prefs };
  }

  shouldAutoApprove(action: AgentAction): boolean {
    const tool = toolRegistry.get(action.toolName);
    if (!tool) return false;
    if (this.prefs.tools.includes(action.toolName)) return true;
    if (action.risk === 'low' && this.prefs.lowRisk) return true;
    if (action.risk === 'medium' && this.prefs.mediumRisk) return true;
    return !tool.requiresApproval && action.risk === 'low';
  }

  createAction(
    partial: Omit<AgentAction, 'id' | 'status' | 'createdAt'>,
  ): AgentAction {
    return {
      ...partial,
      id: createId('action'),
      status: 'pending_approval',
      createdAt: Date.now(),
    };
  }
}

export const approvalManager = new ApprovalManager();
