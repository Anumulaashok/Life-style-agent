import { accessibilityBridge } from './accessibilityBridge';
import type { AccessibilityActionStep, UiTreeDump } from './types';
import { uiTreeThrottle } from './AccessibilityEventThrottle';

export class AccessibilityAutomationClient {
  async getUiTree(force = false): Promise<UiTreeDump> {
    if (!force && !uiTreeThrottle.shouldRun()) {
      return { success: false, error: 'throttled' };
    }
    if (!(await accessibilityBridge.isReady())) {
      return { success: false, error: 'accessibility_not_ready' };
    }
    if (await accessibilityBridge.isBlocked()) {
      return { success: false, error: 'blocked_sensitive_app' };
    }
    return accessibilityBridge.dumpUiTree();
  }

  async executeStep(step: AccessibilityActionStep): Promise<boolean> {
    if (await accessibilityBridge.isBlocked()) {
      return false;
    }

    switch (step.type) {
      case 'open_app':
        return step.packageName
          ? accessibilityBridge.openApp(step.packageName)
          : false;
      case 'click_text':
        return step.target
          ? accessibilityBridge.clickByText(step.target, step.partialMatch ?? true)
          : false;
      case 'click_view_id':
        return step.target ? accessibilityBridge.clickByViewId(step.target) : false;
      case 'set_text':
        return step.target && step.value
          ? accessibilityBridge.setText(step.target, step.value)
          : false;
      case 'scroll_forward':
        return accessibilityBridge.scrollForward();
      case 'back':
        return accessibilityBridge.performBack();
      case 'wait':
        await new Promise<void>(r => setTimeout(r, Number(step.value) || 500));
        return true;
      default:
        return false;
    }
  }
}

export const accessibilityClient = new AccessibilityAutomationClient();
