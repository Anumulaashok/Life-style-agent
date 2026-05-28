import { batteryOptimizer } from '../battery/BatteryOptimizer';

type BatchJob<T> = () => Promise<T>;

interface QueuedJob<T> {
  fn: BatchJob<T>;
  resolve: (v: T) => void;
  reject: (e: unknown) => void;
}

/**
 * Batches AI requests to reduce battery/network spikes.
 */
export class AIRequestBatcher {
  private queue: QueuedJob<unknown>[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private flushing = false;

  schedule<T>(fn: BatchJob<T>, delayMs?: number): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push({ fn, resolve: resolve as (v: unknown) => void, reject });
      const delay =
        delayMs ??
        (batteryOptimizer.getProfile() === 'battery_saver' ? 800 : 200);
      if (this.flushTimer) clearTimeout(this.flushTimer);
      this.flushTimer = setTimeout(() => void this.flush(), delay);
    });
  }

  private async flush(): Promise<void> {
    if (this.flushing || this.queue.length === 0) return;
    this.flushing = true;
    const batch = this.queue.splice(0, 5);
    for (const job of batch) {
      try {
        const result = await job.fn();
        job.resolve(result);
      } catch (e) {
        job.reject(e);
      }
    }
    this.flushing = false;
    if (this.queue.length > 0) {
      this.flushTimer = setTimeout(() => void this.flush(), 100);
    }
  }
}

export const aiRequestBatcher = new AIRequestBatcher();
