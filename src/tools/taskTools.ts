import { useTaskStore } from '../store/taskStore';
import type { AgentToolDefinition } from './types';

export const createTaskTool: AgentToolDefinition = {
  name: 'create_task',
  description: 'Create a new task with title, priority, and category',
  risk: 'low',
  requiresApproval: false,
  async execute(args) {
    const title = String(args.title ?? 'New task');
    useTaskStore.getState().addTasks([
      {
        title,
        category: (args.category as never) ?? 'other',
        priority: (args.priority as never) ?? 'medium',
        estimatedMinutes: Number(args.estimatedMinutes ?? 30),
        suggestedOrder: Number(args.suggestedOrder ?? 1),
        deadlineHint: args.deadlineHint ? String(args.deadlineHint) : null,
      },
    ]);
    return { success: true, message: `Task created: ${title}` };
  },
};

export const listTasksTool: AgentToolDefinition = {
  name: 'list_tasks',
  description: 'List active tasks',
  risk: 'low',
  requiresApproval: false,
  async execute() {
    const tasks = useTaskStore.getState().getActiveTasks();
    return {
      success: true,
      message: `${tasks.length} active tasks`,
      data: { tasks: tasks.map(t => ({ id: t.id, title: t.title, priority: t.priority })) },
    };
  },
};
