import { BaseAgent } from '../core/BaseAgent';
import type { AgentContext, AgentId } from '../core/types';
import { personalityEngine } from '../personality/PersonalityEngine';
import { conversationMemory } from '../memory/ConversationMemoryManager';

export class AssistantAgent extends BaseAgent {
  readonly id: AgentId = 'assistant';
  readonly name = 'LifePilot Assistant';

  protected buildSystemInstruction(context: AgentContext): string {
    const memoryContext = context.memorySnapshot ?? conversationMemory.getContextString();
    const prefs = conversationMemory.getPreferences();

    return `${personalityEngine.buildSystemPrompt({
      userName: prefs.userName,
      preferredTone: personalityEngine.getTone(),
    })}

Memory context:
${memoryContext}`;
  }
}
