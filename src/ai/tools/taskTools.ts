import type { AgentTool } from '../core/types';

export const createTaskTool: AgentTool = {
  name: 'create_task',
  description: 'Create a new task for the user',
  execute: async args => {
    const title = String(args.title ?? 'Untitled task');
    return `Task queued: "${title}"`;
  },
};

export const listTasksTool: AgentTool = {
  name: 'list_tasks',
  description: 'List current user tasks',
  execute: async () => 'Task list retrieved from memory.',
};
