import { create } from 'zustand';

import { agentOrchestrator } from '../agents/orchestrator/AgentOrchestrator';
import { actionMemoryEngine } from '../memory/actionMemory/ActionMemoryEngine';
import { workflowEngine } from '../agents/orchestrator/WorkflowEngine';
import type { SpecialistAgentId } from '../agents/types';
import type { WorkflowRun } from '../agents/types';

interface AgentState {
  activeAgentId: SpecialistAgentId | null;
  workflowRuns: WorkflowRun[];
  setActiveAgent: (id: SpecialistAgentId | null) => void;
  runWorkflow: (workflowId: string) => Promise<WorkflowRun>;
  refreshRuns: () => void;
  listSpecialists: () => ReturnType<typeof agentOrchestrator.listSpecialists>;
}

export const useAgentStore = create<AgentState>((set) => ({
  activeAgentId: null,
  workflowRuns: [],

  setActiveAgent: activeAgentId => set({ activeAgentId }),

  runWorkflow: async workflowId => {
    const run = await workflowEngine.execute(workflowId);
    actionMemoryEngine.capture('workflow', workflowId, run.status, {
      steps: run.steps?.length ?? 0,
    });
    set(state => ({ workflowRuns: [run, ...state.workflowRuns].slice(0, 20) }));
    return run;
  },

  refreshRuns: () => {
    set({ workflowRuns: workflowEngine.getRuns() });
  },

  listSpecialists: () => agentOrchestrator.listSpecialists(),
}));
