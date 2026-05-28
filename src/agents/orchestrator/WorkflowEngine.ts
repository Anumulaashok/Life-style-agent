import { createId } from '../../ai/utils/id';
import { WORKFLOWS, type WorkflowDefinition } from '../../workflows/definitions';
import type { WorkflowRun } from '../types';
import { actionEngine } from './ActionExecutionEngine';

class WorkflowEngine {
  private runs: WorkflowRun[] = [];

  list(): WorkflowDefinition[] {
    return WORKFLOWS;
  }

  getRuns(): WorkflowRun[] {
    return [...this.runs];
  }

  async execute(workflowId: string): Promise<WorkflowRun> {
    const def = WORKFLOWS.find(w => w.id === workflowId);
    if (!def) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    const run: WorkflowRun = {
      id: createId('workflow'),
      workflowId,
      status: 'running',
      startedAt: Date.now(),
      steps: def.steps.map(s => ({ id: s.id, label: s.label, status: 'pending' })),
    };

    this.runs.unshift(run);

    try {
      for (let i = 0; i < def.steps.length; i += 1) {
        const step = def.steps[i];
        run.steps[i].status = 'running';

        if (step.toolName) {
          const payload = resolvePayload(step.payload ?? {});
          await actionEngine.propose(
            step.agentId,
            step.toolName,
            step.label,
            `Workflow: ${def.name}`,
            payload,
          );
        }

        run.steps[i].status = 'completed';
      }

      run.status = 'completed';
      run.completedAt = Date.now();
    } catch (err) {
      run.status = 'failed';
      run.completedAt = Date.now();
      throw err;
    }

    return run;
  }
}

export const workflowEngine = new WorkflowEngine();

function resolvePayload(payload: Record<string, unknown>): Record<string, unknown> {
  const resolved = { ...payload };
  if (resolved.at === '+25m') {
    resolved.at = new Date(Date.now() + 25 * 60_000).toISOString();
  }
  if (resolved.at === '+10m') {
    resolved.at = new Date(Date.now() + 10 * 60_000).toISOString();
  }
  return resolved;
}
