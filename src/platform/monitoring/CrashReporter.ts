interface CrashReport {
  id: string;
  message: string;
  stack?: string;
  timestamp: number;
  context?: Record<string, string>;
}

class CrashReporter {
  private reports: CrashReport[] = [];
  private listeners: Set<(report: CrashReport) => void> = new Set();

  capture(error: unknown, context?: Record<string, string>): void {
    const message = error instanceof Error ? error.message : String(error);
    const stack = error instanceof Error ? error.stack : undefined;

    const report: CrashReport = {
      id: `crash_${Date.now()}`,
      message,
      stack,
      timestamp: Date.now(),
      context,
    };

    this.reports = [report, ...this.reports].slice(0, 20);
    this.listeners.forEach(l => l(report));

    if (__DEV__) {
      console.error('[CrashReporter]', message, stack);
    }
  }

  getReports(): CrashReport[] {
    return [...this.reports];
  }

  onReport(listener: (report: CrashReport) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export const crashReporter = new CrashReporter();

export function installGlobalErrorHandler(): void {
  const errorUtils = (
    globalThis as unknown as {
      ErrorUtils?: {
        getGlobalHandler?: () => (error: unknown, isFatal?: boolean) => void;
        setGlobalHandler: (handler: (error: unknown, isFatal?: boolean) => void) => void;
      };
    }
  ).ErrorUtils;

  if (!errorUtils?.setGlobalHandler) return;

  const originalHandler = errorUtils.getGlobalHandler?.();
  errorUtils.setGlobalHandler((error, isFatal) => {
    crashReporter.capture(error, { fatal: String(isFatal) });
    originalHandler?.(error, isFatal);
  });
}
