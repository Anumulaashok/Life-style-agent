import AsyncStorage from '@react-native-async-storage/async-storage';

import { createId } from '../ai/utils/id';
import { actionPlanner } from '../planner/ActionPlanner';
import { planSimulator } from '../planner/PlanSimulator';
import type { ExecutionPlan } from '../planner/types';
import { executionApprovalManager } from '../approval/ExecutionApprovalManager';
import { auditLog } from '../safety/AuditLog';
import { safetyLayer } from '../safety/SafetyLayer';
import { smartMemoryGraph } from '../memory/SmartMemoryGraph';
import { featureFlags } from '../platform/FeatureFlags';
import { executionReliabilityEngine } from './reliability/ExecutionReliabilityEngine';
import type { ExecutionRun } from './types';

const RUNS_KEY = '@lifepilot/execution-runs';

export class ExecutionEngine {
  private runs: ExecutionRun[] = [];
  private hydrated = false;

  async hydrate(): Promise<void> {
    if (this.hydrated) return;
    try {
      const raw = await AsyncStorage.getItem(RUNS_KEY);
      if (raw) this.runs = JSON.parse(raw) as ExecutionRun[];
    } catch {
      // ignore
    }
    this.hydrated = true;
  }

  async createPlan(goal: string, context?: string): Promise<ExecutionPlan> {
    return actionPlanner.planFromGoal(goal, context);
  }

  async simulatePlan(plan: ExecutionPlan) {
    const simulation = await planSimulator.simulate(plan);
    return { ...plan, simulated: true, simulation };
  }

  async submitPlan(plan: ExecutionPlan): Promise<ExecutionRun> {
    const simulation = await planSimulator.simulate(plan);
    const run: ExecutionRun = {
      id: createId('run'),
      planId: plan.id,
      plan,
      status: simulation.feasible ? 'awaiting_approval' : 'awaiting_approval',
      currentStepIndex: 0,
      approvedStepIds: [],
      startedAt: Date.now(),
      results: [],
    };
    this.runs = [run, ...this.runs].slice(0, 40);
    await this.persist();
    await executionApprovalManager.enqueuePlan(run, simulation.warnings);
    return run;
  }

  async approveSteps(runId: string, stepIds: string[]): Promise<ExecutionRun | null> {
    const run = this.runs.find(r => r.id === runId);
    if (!run) return null;

    run.approvedStepIds = [...new Set([...run.approvedStepIds, ...stepIds])];
    run.status = 'running';
    await this.persist();

    for (let i = 0; i < run.plan.steps.length; i++) {
      const step = run.plan.steps[i]!;
      if (!run.approvedStepIds.includes(step.id)) continue;

      const safety = safetyLayer.evaluateStep(step);
      if (!safety.allowed) {
        run.results.push({
          stepId: step.id,
          success: false,
          detail: safety.reason ?? 'blocked',
        });
        continue;
      }

      let success = false;
      let detail = '';

      if (step.kind === 'accessibility' && step.accessibility) {
        const attempt = await executionReliabilityEngine.executeWithReliability(
          step.accessibility,
          {
            sandbox: featureFlags.isEnabled('executionSandbox'),
            verify: true,
          },
        );
        success = attempt.success;
        detail = success
          ? 'executed_verified'
          : executionReliabilityEngine.explainFailure(attempt);
      } else {
        success = true;
        detail = 'logical_step_recorded';
      }

      run.results.push({ stepId: step.id, success, detail });
      run.currentStepIndex = i + 1;
      await auditLog.record({
        type: 'execution_step',
        label: step.title,
        success,
        detail,
        risk: step.risk,
      });
    }

    run.status = run.results.every(r => r.success) ? 'completed' : 'failed';
    run.completedAt = Date.now();
    await this.persist();

    void smartMemoryGraph.recordWorkflowRun(run.plan.goal, run.status === 'completed');
    return run;
  }

  getRuns(): ExecutionRun[] {
    return [...this.runs];
  }

  getRun(id: string): ExecutionRun | undefined {
    return this.runs.find(r => r.id === id);
  }

  private async persist(): Promise<void> {
    await AsyncStorage.setItem(RUNS_KEY, JSON.stringify(this.runs));
  }
}

export const executionEngine = new ExecutionEngine();
