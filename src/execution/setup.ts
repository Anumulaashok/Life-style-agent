import { env } from '../config/env';
import { executionApprovalManager } from '../approval/ExecutionApprovalManager';
import { executionEngine } from './ExecutionEngine';
import { workflowRecorder } from './WorkflowRecorder';
import { auditLog } from '../safety/AuditLog';
import { safetyLayer } from '../safety/SafetyLayer';
import { smartMemoryGraph } from '../memory/SmartMemoryGraph';

let ready = false;

export async function initializeExecution(): Promise<void> {
  if (ready) return;
  executionApprovalManager.setMode(env.executionApprovalMode);
  safetyLayer.setConfig({ readOnlyMode: env.executionReadOnly });

  await Promise.all([
    executionEngine.hydrate(),
    workflowRecorder.hydrate(),
    auditLog.hydrate(),
    smartMemoryGraph.hydrate(),
  ]);
  ready = true;
}
