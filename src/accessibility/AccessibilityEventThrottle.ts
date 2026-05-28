/**
 * Throttles high-frequency accessibility/UI polling to save battery.
 */
export class AccessibilityEventThrottle {
  private lastRunMs = 0;

  constructor(private minIntervalMs: number) {}

  shouldRun(now = Date.now()): boolean {
    if (now - this.lastRunMs < this.minIntervalMs) {
      return false;
    }
    this.lastRunMs = now;
    return true;
  }

  reset(): void {
    this.lastRunMs = 0;
  }
}

export const uiTreeThrottle = new AccessibilityEventThrottle(2500);
export const ocrThrottle = new AccessibilityEventThrottle(5000);
