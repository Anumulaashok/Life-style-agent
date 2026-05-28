interface PerformanceMetric {
  name: string;
  durationMs: number;
  timestamp: number;
  metadata?: Record<string, string | number>;
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private timers = new Map<string, number>();

  start(name: string): void {
    this.timers.set(name, Date.now());
  }

  end(name: string, metadata?: Record<string, string | number>): number {
    const start = this.timers.get(name);
    if (!start) return 0;

    const durationMs = Date.now() - start;
    this.timers.delete(name);
    this.record(name, durationMs, metadata);
    return durationMs;
  }

  record(
    name: string,
    durationMs: number,
    metadata?: Record<string, string | number>,
  ): void {
    this.metrics.push({ name, durationMs, timestamp: Date.now(), metadata });
    if (this.metrics.length > 100) {
      this.metrics = this.metrics.slice(-50);
    }
  }

  getMetrics(name?: string): PerformanceMetric[] {
    if (name) return this.metrics.filter(m => m.name === name);
    return [...this.metrics];
  }

  getAverageDuration(name: string): number {
    const filtered = this.metrics.filter(m => m.name === name);
    if (filtered.length === 0) return 0;
    return filtered.reduce((s, m) => s + m.durationMs, 0) / filtered.length;
  }
}

export const performanceMonitor = new PerformanceMonitor();

export async function measureAsync<T>(
  name: string,
  fn: () => Promise<T>,
): Promise<T> {
  performanceMonitor.start(name);
  try {
    return await fn();
  } finally {
    performanceMonitor.end(name);
  }
}
