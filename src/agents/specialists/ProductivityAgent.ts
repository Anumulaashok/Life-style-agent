import { BaseSpecialist } from './BaseSpecialist';

export class ProductivityAgent extends BaseSpecialist {
  readonly id = 'productivity' as const;
  readonly name = 'Productivity Agent';
  readonly description = 'Tasks, priorities, and focus planning';

  async createTask(title: string, priority = 'medium') {
    return this.runTool(
      'create_task',
      'Create task',
      `Add task: ${title}`,
      { title, priority, category: 'work' },
    );
  }

  async organizePlan(items: string[]) {
    return items.map((title, i) =>
      this.runTool('create_task', 'Plan item', title, {
        title,
        priority: i === 0 ? 'high' : 'medium',
        suggestedOrder: i + 1,
      }),
    );
  }
}

export const productivityAgent = new ProductivityAgent();
