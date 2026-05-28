import { BaseSpecialist } from './BaseSpecialist';

export class SchedulingAgent extends BaseSpecialist {
  readonly id = 'scheduling' as const;
  readonly name = 'Scheduling Agent';
  readonly description = 'Reminders and calendar planning';

  async scheduleReminder(title: string, at: string) {
    return this.runTool(
      'schedule_reminder',
      'Schedule reminder',
      `Reminder: ${title}`,
      { title, at },
    );
  }

  async proposeEvent(title: string, start: string, durationMinutes = 30) {
    return this.runTool(
      'schedule_event',
      'Calendar event',
      `Proposed event: ${title}`,
      { title, start, durationMinutes },
    );
  }
}

export const schedulingAgent = new SchedulingAgent();
