import { BaseSpecialist } from './BaseSpecialist';

export class HealthAgent extends BaseSpecialist {
  readonly id = 'health' as const;
  readonly name = 'Health & Habit Agent';
  readonly description = 'Habits, breaks, and wellness';

  async logHabit(habit: string) {
    return this.runTool(
      'store_goal',
      'Track habit',
      `Tracking habit: ${habit}`,
      { title: habit, description: 'health habit' },
    );
  }

  async scheduleBreak() {
    const at = new Date(Date.now() + 5 * 60_000).toISOString();
    return this.runTool(
      'schedule_reminder',
      'Break reminder',
      'Take a 5-minute break',
      { title: 'Stretch break', at },
    );
  }
}

export const healthAgent = new HealthAgent();
