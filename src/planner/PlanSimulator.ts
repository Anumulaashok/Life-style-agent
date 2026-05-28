import { accessibilityBridge } from '../accessibility/accessibilityBridge';
import type { ExecutionPlan, PlanSimulationResult } from './types';

export class PlanSimulator {
  async simulate(plan: ExecutionPlan): Promise<PlanSimulationResult> {
    const warnings: string[] = [];
    const blockedSteps: string[] = [];

    const ready = await accessibilityBridge.isReady();
    const blocked = await accessibilityBridge.isBlocked();

    for (const step of plan.steps) {
      if (step.kind === 'accessibility' && !ready) {
        warnings.push(`"${step.title}" needs accessibility enabled.`);
        blockedSteps.push(step.id);
      }
      if (step.kind === 'accessibility' && blocked) {
        warnings.push(`"${step.title}" blocked on sensitive app.`);
        blockedSteps.push(step.id);
      }
      if (step.risk === 'high') {
        warnings.push(`"${step.title}" is high risk — manual approval required.`);
      }
    }

    return {
      planId: plan.id,
      feasible: blockedSteps.length === 0,
      warnings,
      blockedSteps,
    };
  }
}

export const planSimulator = new PlanSimulator();
