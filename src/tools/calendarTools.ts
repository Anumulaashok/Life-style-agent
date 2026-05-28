import type { AgentToolDefinition } from './types';

export const scheduleEventTool: AgentToolDefinition = {
  name: 'schedule_event',
  description: 'Propose a calendar event (requires approval)',
  risk: 'high',
  requiresApproval: true,
  async execute(args) {
    const title = String(args.title ?? 'Event');
    const start = String(args.start ?? '');
    const durationMin = Number(args.durationMinutes ?? 30);
    return {
      success: true,
      message: `Event proposed: ${title}`,
      data: { title, start, durationMin },
    };
  },
};
