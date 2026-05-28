import { AppState, type AppStateStatus } from 'react-native';

type BackgroundTask = {
  id: string;
  intervalMs: number;
  fn: () => void | Promise<void>;
  runInBackground: boolean;
};

class BackgroundTaskManager {
  private tasks = new Map<string, BackgroundTask>();
  private intervals = new Map<string, ReturnType<typeof setInterval>>();
  private appState: AppStateStatus = 'active';

  constructor() {
    AppState.addEventListener('change', this.handleAppState);
  }

  register(task: BackgroundTask): void {
    this.tasks.set(task.id, task);
    this.schedule(task);
  }

  unregister(id: string): void {
    const interval = this.intervals.get(id);
    if (interval) clearInterval(interval);
    this.intervals.delete(id);
    this.tasks.delete(id);
  }

  private schedule(task: BackgroundTask): void {
    const existing = this.intervals.get(task.id);
    if (existing) clearInterval(existing);

    const interval = setInterval(() => {
      if (this.appState === 'active' || task.runInBackground) {
        void task.fn();
      }
    }, task.intervalMs);

    this.intervals.set(task.id, interval);
  }

  private handleAppState = (state: AppStateStatus): void => {
    this.appState = state;
  };

  getActiveTaskIds(): string[] {
    return [...this.tasks.keys()];
  }
}

export const backgroundTaskManager = new BackgroundTaskManager();
