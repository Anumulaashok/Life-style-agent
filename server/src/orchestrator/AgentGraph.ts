/**
 * LangGraph-inspired multi-agent orchestration pipeline.
 * Nodes: route → delegate → collaborate → finalize
 */
import { eventBus } from '../events/EventBus.js';
import { jobQueue } from '../queue/JobQueue.js';

export type AgentNodeId =
  | 'morning_planning'
  | 'coding_sprint'
  | 'meeting_prep'
  | 'burnout_prevention'
  | 'productivity'
  | 'communication'
  | 'scheduling'
  | 'health';

export interface GraphState {
  userId: string;
  input: string;
  routedAgent: AgentNodeId;
  messages: Array<{ from: string; to: string; content: string }>;
  actions: Array<{ tool: string; payload: Record<string, unknown> }>;
  reply: string;
}

const AGENT_KEYWORDS: Record<AgentNodeId, RegExp> = {
  morning_planning: /morning|plan my day|daily plan/i,
  coding_sprint: /coding|sprint|debug|pr|commit/i,
  meeting_prep: /meeting|interview prep|calendar/i,
  burnout_prevention: /burnout|tired|overwhelmed|break/i,
  productivity: /task|focus|productivity/i,
  communication: /reply|email|slack|message/i,
  scheduling: /schedule|remind|calendar event/i,
  health: /health|habit|wellness/i,
};

export class AgentGraph {
  route(input: string): AgentNodeId {
    for (const [agent, pattern] of Object.entries(AGENT_KEYWORDS) as [
      AgentNodeId,
      RegExp,
    ][]) {
      if (pattern.test(input)) return agent;
    }
    return 'productivity';
  }

  async run(userId: string, input: string): Promise<GraphState> {
    const state: GraphState = {
      userId,
      input,
      routedAgent: this.route(input),
      messages: [],
      actions: [],
      reply: '',
    };

    eventBus.publish({
      type: 'agent.started',
      agentId: state.routedAgent,
      userId,
    });

    // Collaborate node — specialist handoffs
    if (/overload|too much/i.test(input)) {
      state.messages.push({
        from: 'productivity',
        to: 'scheduling',
        content: 'Reprioritize workload',
      });
      state.messages.push({
        from: 'health',
        to: 'productivity',
        content: 'Suggest recovery break',
      });
      state.actions.push({ tool: 'schedule_break', payload: { minutes: 10 } });
    }

    if (state.routedAgent === 'coding_sprint') {
      state.actions.push({ tool: 'coding_assist', payload: { mode: 'debug' } });
    }

    if (state.routedAgent === 'meeting_prep') {
      state.actions.push({ tool: 'calendar_block', payload: { title: 'Prep block' } });
    }

    // Finalize
    state.reply = this.buildReply(state);

    eventBus.publish({
      type: 'agent.completed',
      agentId: state.routedAgent,
      userId,
      output: state,
    });

    return state;
  }

  private buildReply(state: GraphState): string {
    const parts = [
      `**${state.routedAgent.replace(/_/g, ' ')}** agent orchestrated your request.`,
    ];
    if (state.messages.length > 0) {
      parts.push(
        `Collaboration: ${state.messages.map(m => `${m.from}→${m.to}`).join(', ')}`,
      );
    }
    if (state.actions.length > 0) {
      parts.push(`Actions queued: ${state.actions.map(a => a.tool).join(', ')}`);
    }
    return parts.join('\n');
  }
}

export const agentGraph = new AgentGraph();

jobQueue.register('agent.run', async job => {
  const userId = String(job.payload.userId ?? '');
  const input = String(job.payload.input ?? '');
  await agentGraph.run(userId, input);
});

jobQueue.register('workflow.scheduled', async job => {
  eventBus.publish({
    type: 'workflow.scheduled',
    workflowId: String(job.payload.workflowId ?? ''),
    userId: String(job.payload.userId ?? ''),
  });
});
