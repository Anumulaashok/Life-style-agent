import type { ExecutionPlanStep } from '../planner/types';
import { accessibilityBridge } from '../accessibility/accessibilityBridge';
import { usePrivacyStore } from '../store/privacyStore';
import type { SafetyConfig, SafetyEvaluation } from './types';
import { sensitiveAppGuard } from './SensitiveAppGuard';

const DEFAULT_CONFIG: SafetyConfig = {
  readOnlyMode: false,
  bankingAutoDisable: true,
  maxHighRiskPerHour: 5,
};

export class SafetyLayer {
  private config: SafetyConfig = { ...DEFAULT_CONFIG };
  private highRiskCount = 0;
  private hourStart = Date.now();

  setConfig(partial: Partial<SafetyConfig>): void {
    this.config = { ...this.config, ...partial };
  }

  getConfig(): SafetyConfig {
    return { ...this.config };
  }

  evaluateStep(step: ExecutionPlanStep): SafetyEvaluation {
    if (this.config.readOnlyMode) {
      return {
        allowed: false,
        reason: 'Read-only mode is enabled',
        requiresManualApproval: true,
      };
    }

    const fg = usePrivacyStore.getState().excludedPackages;
    // foreground checked async in engine; sync guard for known banking list
    if (step.risk === 'high') {
      this.tickHighRiskWindow();
      if (this.highRiskCount > this.config.maxHighRiskPerHour) {
        return {
          allowed: false,
          reason: 'High-risk action limit reached',
          requiresManualApproval: true,
        };
      }
      return {
        allowed: false,
        reason: 'High-risk step requires explicit approval',
        requiresManualApproval: true,
      };
    }

    return {
      allowed: true,
      requiresManualApproval: step.risk === 'medium',
    };
  }

  async evaluateForeground(): Promise<SafetyEvaluation> {
    const pkg = await accessibilityBridge.getForegroundPackage();
    if (!pkg) {
      return { allowed: true, requiresManualApproval: false };
    }

    const excluded = usePrivacyStore.getState().excludedPackages;
    if (
      this.config.bankingAutoDisable &&
      sensitiveAppGuard.isAutomationBlocked(pkg, excluded)
    ) {
      return {
        allowed: false,
        reason: `Automation disabled on ${pkg}`,
        requiresManualApproval: true,
      };
    }

    return { allowed: true, requiresManualApproval: false };
  }

  private tickHighRiskWindow(): void {
    const now = Date.now();
    if (now - this.hourStart > 3_600_000) {
      this.hourStart = now;
      this.highRiskCount = 0;
    }
    this.highRiskCount += 1;
  }
}

export const safetyLayer = new SafetyLayer();
