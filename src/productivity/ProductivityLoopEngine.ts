import { useContextStore } from '../store/contextStore';
import { useTaskStore } from '../store/taskStore';
import { useProactiveStore } from '../store/proactiveStore';

export interface ProductivityNudge {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  body: string;
  actionId?: string;
}

const SWITCH_THRESHOLD = 14;
const SWITCH_WINDOW_MS = 8 * 60_000;

export class ProductivityLoopEngine {
  private appSwitchTimestamps: number[] = [];
  private lastForegroundPackage: string | null = null;

  tick(): ProductivityNudge[] {
    const nudges: ProductivityNudge[] = [];
    const snapshot = useContextStore.getState().snapshot;
    const fg = snapshot?.foregroundApp;

    if (fg?.packageName && fg.packageName !== this.lastForegroundPackage) {
      this.lastForegroundPackage = fg.packageName;
      this.appSwitchTimestamps.push(Date.now());
    }

    const now = Date.now();
    this.appSwitchTimestamps = this.appSwitchTimestamps.filter(
      t => now - t < SWITCH_WINDOW_MS,
    );

    if (this.appSwitchTimestamps.length >= SWITCH_THRESHOLD) {
      nudges.push({
        id: 'context-switch',
        severity: 'warning',
        title: 'Context switching spike',
        body: `You've switched apps ${this.appSwitchTimestamps.length} times in 8 minutes. Finish one task before jumping.`,
        actionId: 'focus_mode',
      });
    }

    const tasks = useTaskStore.getState().tasks.filter(t => !t.completed);
    const highPriority = tasks.filter(t => t.priority === 'high');
    if (highPriority.length > 0 && fg?.category === 'distraction') {
      nudges.push({
        id: 'distraction-social',
        severity: 'critical',
        title: 'High-priority work waiting',
        body: `Continue "${highPriority[0]!.title}" before social apps steal momentum.`,
        actionId: 'open_tasks',
      });
    }

    if (fg?.scrollEventCount && fg.scrollEventCount > 30) {
      nudges.push({
        id: 'scroll-loop',
        severity: 'info',
        title: 'Scrolling loop detected',
        body: 'Take a 2-minute reset or start a focus sprint.',
        actionId: 'focus_mode',
      });
    }

    const showCard = useProactiveStore.getState().showCard;
    nudges.slice(0, 1).forEach(n => {
      showCard({
        id: n.id,
        type: 'distraction_warning',
        priority: n.severity === 'critical' ? 'high' : 'medium',
        title: n.title,
        message: n.body,
        actionLabel: 'Act',
        actionId: n.actionId,
        createdAt: now,
        expiresAt: now + 15 * 60_000,
        contextReason: 'productivity_loop',
      });
    });

    return nudges;
  }
}

export const productivityLoopEngine = new ProductivityLoopEngine();
