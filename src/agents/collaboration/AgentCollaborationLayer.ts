import { createId } from '../../ai/utils/id';
import { communicationAgent } from '../specialists/CommunicationAgent';
import { healthAgent } from '../specialists/HealthAgent';
import { productivityAgent } from '../specialists/ProductivityAgent';
import type { AgentAction } from '../types';
import type { WorkloadForecast } from '../../prediction/types';

export interface CollaborationMessage {
  id: string;
  fromAgent: string;
  toAgent: string;
  intent: string;
  payload: Record<string, unknown>;
  timestamp: number;
}

export interface CollaborationSession {
  id: string;
  topic: string;
  messages: CollaborationMessage[];
  actions: AgentAction[];
  summary: string;
}

/**
 * Multi-agent collaboration — agents delegate and negotiate via shared session.
 */
export class AgentCollaborationLayer {
  private sessions: CollaborationSession[] = [];

  async runCollaborativeSession(
    topic: string,
    workload: WorkloadForecast,
    overloadTaskCount: number,
  ): Promise<CollaborationSession> {
    const messages: CollaborationMessage[] = [];
    const actions: AgentAction[] = [];

    messages.push({
      id: createId('msg'),
      fromAgent: 'productivity',
      toAgent: 'scheduling',
      intent: 'overload_detected',
      payload: { score: workload.score, tasks: overloadTaskCount },
      timestamp: Date.now(),
    });

    if (workload.recommendedReprioritize && overloadTaskCount > 0) {
      actions.push(
        await productivityAgent.createTask(
          `Reprioritize: defer ${Math.min(3, overloadTaskCount)} low-priority items`,
        ),
      );
      messages.push({
        id: createId('msg'),
        fromAgent: 'scheduling',
        toAgent: 'productivity',
        intent: 'reprioritize_ack',
        payload: { deferred: Math.min(3, overloadTaskCount) },
        timestamp: Date.now(),
      });
    }

    if (workload.score > 70) {
      messages.push({
        id: createId('msg'),
        fromAgent: 'health',
        toAgent: 'productivity',
        intent: 'recommend_break',
        payload: { minutes: 10 },
        timestamp: Date.now(),
      });
      const breakAction = await healthAgent.scheduleBreak();
      actions.push(breakAction);
    }

    if (/delay|reply|message/i.test(topic)) {
      actions.push(
        await communicationAgent.draftReply(
          'team',
          'Draft a polite delay message explaining workload and revised timeline',
        ),
      );
      messages.push({
        id: createId('msg'),
        fromAgent: 'communication',
        toAgent: 'scheduling',
        intent: 'delay_draft_ready',
        payload: {},
        timestamp: Date.now(),
      });
    }

    const summary = [
      `Productivity ↔ Scheduling: ${workload.narrative}`,
      actions.length > 0
        ? `Coordinated ${actions.length} action(s) across agents.`
        : 'No actions required.',
    ].join('\n');

    const session: CollaborationSession = {
      id: createId('collab'),
      topic,
      messages,
      actions,
      summary,
    };

    this.sessions = [session, ...this.sessions].slice(0, 20);
    return session;
  }

  getRecentSessions(): CollaborationSession[] {
    return [...this.sessions];
  }
}

export const agentCollaborationLayer = new AgentCollaborationLayer();
