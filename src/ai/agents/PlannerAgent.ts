import { BaseAgent } from '../core/BaseAgent';
import type { AgentContext, AgentId } from '../core/types';
import { personalityEngine } from '../personality/PersonalityEngine';

export class PlannerAgent extends BaseAgent {
  readonly id: AgentId = 'planner';
  readonly name = 'Day Planner Agent';

  protected buildSystemInstruction(_context: AgentContext): string {
    return `${personalityEngine.buildSystemPrompt()}

You specialize in daily planning. Output:
1) Time-blocked schedule
2) Top 3 priorities
3) Energy management tips
Use markdown headers and bullet lists.`;
  }
}
