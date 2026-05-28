import { BaseAgent } from '../core/BaseAgent';
import type { AgentContext, AgentId } from '../core/types';
import type { GenerateOptions } from '../../services/ai/types';
import { TASK_AGENT_PROMPT } from '../prompts/systemPrompts';

export class TaskAgent extends BaseAgent {
  readonly id: AgentId = 'task';
  readonly name = 'Task Intelligence Agent';

  protected buildSystemInstruction(_context: AgentContext): string {
    return TASK_AGENT_PROMPT;
  }

  protected getGenerateOptions(): GenerateOptions {
    return {
      temperature: 0.3,
      maxOutputTokens: 1500,
      jsonMode: true,
    };
  }
}
