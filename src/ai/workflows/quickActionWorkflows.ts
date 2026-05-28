import type { QuickActionId } from '../prompts/quickActions';
import { QUICK_ACTIONS } from '../prompts/quickActions';
import { agentManager } from '../core/AgentManager';
import { conversationMemory } from '../memory/ConversationMemoryManager';
import type { AgentId } from '../core/types';

export function getQuickAction(id: QuickActionId) {
  return QUICK_ACTIONS.find(a => a.id === id);
}

export async function runQuickAction(
  id: QuickActionId,
  onToken?: (token: string) => void,
): Promise<{ text: string; agentId: AgentId }> {
  const action = getQuickAction(id);
  if (!action) {
    throw new Error(`Unknown quick action: ${id}`);
  }

  const context = {
    conversationHistory: conversationMemory.toAIMessages(),
    memorySnapshot: conversationMemory.getContextString(),
  };

  const agentId: AgentId =
    action.agentHint === 'task'
      ? 'task'
      : action.agentHint === 'planner'
        ? 'planner'
        : 'assistant';

  const input = { prompt: action.prompt, context, stream: true };

  if (onToken) {
    const result = await agentManager.runStream(input, onToken, agentId);
    return { text: result.text, agentId };
  }

  const result = await agentManager.run(input, agentId);
  return { text: result.text, agentId };
}
