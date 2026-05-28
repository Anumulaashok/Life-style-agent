import { createId } from '../ai/utils/id';
import type { ExecutionRun } from '../execution/types';
import type { ExecutionPlanStep } from '../planner/types';
import type {
  ApprovalMode,
  ExecutionPreview,
  PendingExecutionApproval,
} from './types';

const TRUSTED_PACKAGES = new Set([
  'com.Slack',
  'com.google.android.calendar',
  'com.google.android.keep',
  'com.atlassian.android.jira.core',
]);

export class ExecutionApprovalManager {
  private mode: ApprovalMode = 'assisted';
  private trustedPackages = new Set(TRUSTED_PACKAGES);
  private queue: PendingExecutionApproval[] = [];

  setMode(mode: ApprovalMode): void {
    this.mode = mode;
  }

  getMode(): ApprovalMode {
    return this.mode;
  }

  setTrustedPackages(packages: string[]): void {
    this.trustedPackages = new Set(packages);
  }

  enqueuePlan(run: ExecutionRun, warnings: string[]): PendingExecutionApproval {
    const steps = run.plan.steps.map(s => ({
      ...s,
      selected: this.shouldAutoSelectStep(s),
    }));

    const preview: ExecutionPreview = {
      id: createId('preview'),
      planId: run.plan.id,
      goal: run.plan.goal,
      summary: run.plan.summary,
      warnings,
      steps,
      riskyCount: steps.filter(s => s.risk !== 'low').length,
      createdAt: Date.now(),
    };

    const item: PendingExecutionApproval = {
      id: createId('approval'),
      run,
      preview,
      mode: this.mode,
    };

    this.queue = [item, ...this.queue].slice(0, 20);
    return item;
  }

  getQueue(): PendingExecutionApproval[] {
    return [...this.queue];
  }

  getPending(id: string): PendingExecutionApproval | undefined {
    return this.queue.find(q => q.id === id);
  }

  consume(id: string): PendingExecutionApproval | undefined {
    const item = this.queue.find(q => q.id === id);
    this.queue = this.queue.filter(q => q.id !== id);
    return item;
  }

  getSelectedStepIds(preview: ExecutionPreview): string[] {
    return preview.steps.filter(s => s.selected).map(s => s.id);
  }

  private shouldAutoSelectStep(step: ExecutionPlanStep): boolean {
    if (this.mode === 'read_only') return false;
    if (this.mode === 'manual') return step.risk === 'low';
    if (this.mode === 'assisted') return step.risk !== 'high';
    if (this.mode === 'trusted_apps') {
      const pkg = step.accessibility?.packageName;
      if (pkg && this.trustedPackages.has(pkg) && step.risk === 'low') {
        return true;
      }
      return step.risk === 'low';
    }
    return false;
  }
}

export const executionApprovalManager = new ExecutionApprovalManager();
