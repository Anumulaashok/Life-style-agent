import { overlayBridge } from './overlayBridge';
import { useOverlayStore } from '../store/overlayStore';

export interface OverlayWidgetUpdate {
  focusMinutes: number;
  tasksRemaining: number;
  mode: string;
  expanded?: boolean;
}

export interface OverlayIntelligenceUpdate {
  productivityScore: number;
  mood: string;
}

let widgetPending: OverlayWidgetUpdate | null = null;
let intelligencePending: OverlayIntelligenceUpdate | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;

function canUpdateOverlay(): boolean {
  const { onboardingComplete, nativeOverlayActive } = useOverlayStore.getState();
  return (
    overlayBridge.isSupported &&
    onboardingComplete &&
    nativeOverlayActive
  );
}

async function flush(): Promise<void> {
  if (flushing || !canUpdateOverlay()) {
    widgetPending = null;
    intelligencePending = null;
    return;
  }

  const status = await overlayBridge.getStatus();
  if (!status?.isShowing) {
    widgetPending = null;
    intelligencePending = null;
    return;
  }

  flushing = true;
  try {
    if (widgetPending) {
      const w = widgetPending;
      await overlayBridge.setOverlayWidgets(
        w.focusMinutes,
        w.tasksRemaining,
        w.mode,
        w.expanded ?? false,
      );
      widgetPending = null;
    }
    if (intelligencePending) {
      const i = intelligencePending;
      await overlayBridge.setOverlayIntelligence(
        i.productivityScore,
        i.mood,
      );
      intelligencePending = null;
    }
  } catch {
    // Native module rejects if overlay detached — safe to ignore
  } finally {
    flushing = false;
  }
}

function scheduleFlush(): void {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flush();
  }, 400);
}

export function scheduleOverlayWidgetUpdate(update: OverlayWidgetUpdate): void {
  if (!canUpdateOverlay()) return;
  widgetPending = update;
  scheduleFlush();
}

export function scheduleOverlayIntelligenceUpdate(
  update: OverlayIntelligenceUpdate,
): void {
  if (!canUpdateOverlay()) return;
  intelligencePending = update;
  scheduleFlush();
}

export function cancelOverlayUpdates(): void {
  widgetPending = null;
  intelligencePending = null;
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
}
