import { createId } from '../../ai/utils/id';
import { accessibilityClient } from '../../accessibility/AccessibilityAutomationClient';
import type { AccessibilityActionStep } from '../../accessibility/types';
import { auditLog } from '../../safety/AuditLog';

export interface ExecutionAttempt {
  id: string;
  stepLabel: string;
  success: boolean;
  attempts: number;
  verified: boolean;
  error?: string;
  rolledBack: boolean;
}

const MAX_RETRIES = 3;
const VERIFY_DELAY_MS = 400;

export class ExecutionReliabilityEngine {
  async executeWithReliability(
    step: AccessibilityActionStep,
    options?: { sandbox?: boolean; verify?: boolean },
  ): Promise<ExecutionAttempt> {
    const attempt: ExecutionAttempt = {
      id: createId('attempt'),
      stepLabel: step.label,
      success: false,
      attempts: 0,
      verified: false,
      rolledBack: false,
    };

    if (options?.sandbox && step.risk === 'high') {
      attempt.error = 'Sandbox blocked high-risk action';
      await auditLog.record({
        type: 'execution_sandbox',
        label: step.label,
        success: false,
        detail: attempt.error,
        risk: step.risk,
      });
      return attempt;
    }

    for (let i = 0; i < MAX_RETRIES; i++) {
      attempt.attempts += 1;
      const ok = await accessibilityClient.executeStep(step);
      if (!ok) {
        await new Promise<void>(r => setTimeout(r, VERIFY_DELAY_MS * (i + 1)));
        continue;
      }

      if (options?.verify !== false) {
        attempt.verified = await this.verifyStep(step);
      } else {
        attempt.verified = true;
      }

      if (attempt.verified) {
        attempt.success = true;
        break;
      }
    }

    if (!attempt.success && step.type !== 'back') {
      attempt.rolledBack = await accessibilityClient.executeStep({ ...step, type: 'back', label: 'rollback' });
    }

    await auditLog.record({
      type: 'reliable_execution',
      label: step.label,
      success: attempt.success,
      detail: attempt.error ?? `attempts=${attempt.attempts} verified=${attempt.verified}`,
      risk: step.risk,
    });

    return attempt;
  }

  private async verifyStep(step: AccessibilityActionStep): Promise<boolean> {
    if (step.type === 'open_app') return true;
    if (step.type === 'wait') return true;

    await new Promise<void>(r => setTimeout(r, VERIFY_DELAY_MS));
    const tree = await accessibilityClient.getUiTree(true);
    if (!tree.success) return false;

    if (step.type === 'click_text' && step.target) {
      const nodes = tree.nodes ?? [];
      return nodes.some(n =>
        n.text.toLowerCase().includes(step.target!.toLowerCase()),
      );
    }

    return tree.nodeCount !== undefined && tree.nodeCount > 0;
  }

  explainFailure(attempt: ExecutionAttempt): string {
    if (attempt.error) return attempt.error;
    if (!attempt.success) {
      return `Failed after ${attempt.attempts} attempts. ${attempt.rolledBack ? 'Rolled back safely.' : 'Manual check recommended.'}`;
    }
    return 'Executed and verified successfully.';
  }
}

export const executionReliabilityEngine = new ExecutionReliabilityEngine();
