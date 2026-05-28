import { create } from 'zustand';

import { executionApprovalManager } from '../approval/ExecutionApprovalManager';
import type { PendingExecutionApproval } from '../approval/types';
import { executionEngine } from '../execution/ExecutionEngine';
import { workflowRecorder } from '../execution/WorkflowRecorder';
import type { ExecutionPlan } from '../planner/types';
import type { ExecutionRun, RecordedWorkflow } from '../execution/types';
import { auditLog } from '../safety/AuditLog';
import type { AuditEntry } from '../safety/types';
import type { ApprovalMode } from '../approval/types';

interface ExecutionState {
  runs: ExecutionRun[];
  pendingApprovals: PendingExecutionApproval[];
  recordedWorkflows: RecordedWorkflow[];
  auditEntries: AuditEntry[];
  approvalMode: ApprovalMode;
  isPlanning: boolean;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  setApprovalMode: (mode: ApprovalMode) => void;
  createAndSubmitPlan: (goal: string, context?: string) => Promise<ExecutionPlan | null>;
  approveExecution: (approvalId: string, stepIds: string[]) => Promise<void>;
  rejectExecution: (approvalId: string) => void;
  startRecording: (name: string) => void;
  stopRecording: () => Promise<RecordedWorkflow | null>;
  refreshAudit: () => void;
}

export const useExecutionStore = create<ExecutionState>((set, get) => ({
  runs: [],
  pendingApprovals: [],
  recordedWorkflows: [],
  auditEntries: [],
  approvalMode: 'assisted',
  isPlanning: false,
  hydrated: false,

  hydrate: async () => {
    await Promise.all([
      executionEngine.hydrate(),
      workflowRecorder.hydrate(),
      auditLog.hydrate(),
    ]);
    set({
      runs: executionEngine.getRuns(),
      pendingApprovals: executionApprovalManager.getQueue(),
      recordedWorkflows: workflowRecorder.getWorkflows(),
      auditEntries: auditLog.getRecent(),
      hydrated: true,
    });
  },

  setApprovalMode: mode => {
    executionApprovalManager.setMode(mode);
    set({ approvalMode: mode });
  },

  createAndSubmitPlan: async (goal, context) => {
    set({ isPlanning: true });
    try {
      const plan = await executionEngine.createPlan(goal, context);
      await executionEngine.simulatePlan(plan);
      await executionEngine.submitPlan(plan);
      set({
        runs: executionEngine.getRuns(),
        pendingApprovals: executionApprovalManager.getQueue(),
      });
      return plan;
    } finally {
      set({ isPlanning: false });
    }
  },

  approveExecution: async (approvalId, stepIds) => {
    const pending = executionApprovalManager.getPending(approvalId);
    if (!pending) return;
    executionApprovalManager.consume(approvalId);
    await executionEngine.approveSteps(pending.run.id, stepIds);
    set({
      runs: executionEngine.getRuns(),
      pendingApprovals: executionApprovalManager.getQueue(),
      auditEntries: auditLog.getRecent(),
    });
  },

  rejectExecution: approvalId => {
    executionApprovalManager.consume(approvalId);
    set({ pendingApprovals: executionApprovalManager.getQueue() });
  },

  startRecording: name => {
    workflowRecorder.startRecording(name);
  },

  stopRecording: async () => {
    const wf = await workflowRecorder.stopRecording();
    set({ recordedWorkflows: workflowRecorder.getWorkflows() });
    return wf;
  },

  refreshAudit: () => set({ auditEntries: auditLog.getRecent() }),
}));
