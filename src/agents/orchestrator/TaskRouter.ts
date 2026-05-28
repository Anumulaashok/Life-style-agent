import type { RoutedTask, SpecialistAgentId } from '../types';

const RULES: Array<{
  keywords: RegExp;
  agentId: SpecialistAgentId;
  confidence: number;
  reason: string;
}> = [
  {
    keywords: /schedule|calendar|meeting|appointment|remind/i,
    agentId: 'scheduling',
    confidence: 0.9,
    reason: 'Scheduling intent detected',
  },
  {
    keywords: /reply|message|slack|email|draft|send/i,
    agentId: 'communication',
    confidence: 0.88,
    reason: 'Communication intent detected',
  },
  {
    keywords: /code|bug|error|stack|commit|react|node|java|spring|python|typescript/i,
    agentId: 'coding',
    confidence: 0.92,
    reason: 'Coding context detected',
  },
  {
    keywords: /research|learn|article|read|summarize.*web/i,
    agentId: 'research',
    confidence: 0.85,
    reason: 'Research intent detected',
  },
  {
    keywords: /gym|health|habit|sleep|water|workout/i,
    agentId: 'health',
    confidence: 0.86,
    reason: 'Health/habit intent detected',
  },
  {
    keywords: /task|todo|priority|plan|focus|productivity/i,
    agentId: 'productivity',
    confidence: 0.84,
    reason: 'Productivity intent detected',
  },
];

export class TaskRouter {
  route(input: string, foregroundCategory?: string): RoutedTask {
    if (foregroundCategory === 'development') {
      return {
        agentId: 'coding',
        confidence: 0.95,
        reason: 'Development app in foreground',
      };
    }

    for (const rule of RULES) {
      if (rule.keywords.test(input)) {
        return {
          agentId: rule.agentId,
          confidence: rule.confidence,
          reason: rule.reason,
        };
      }
    }

    return {
      agentId: 'productivity',
      confidence: 0.6,
      reason: 'Default productivity routing',
    };
  }
}

export const taskRouter = new TaskRouter();
