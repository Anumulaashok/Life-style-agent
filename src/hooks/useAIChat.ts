import { useCallback } from 'react';

import type { QuickActionId } from '../ai/prompts/quickActions';
import { useAssistantStore } from '../store/assistantStore';

export function useAIChat() {
  const messages = useAssistantStore(s => s.messages);
  const status = useAssistantStore(s => s.status);
  const inputDraft = useAssistantStore(s => s.inputDraft);
  const streamingMessageId = useAssistantStore(s => s.streamingMessageId);
  const error = useAssistantStore(s => s.error);
  const personalityBanner = useAssistantStore(s => s.personalityBanner);

  const setInputDraft = useAssistantStore(s => s.setInputDraft);
  const sendMessage = useAssistantStore(s => s.sendMessage);
  const runQuickActionById = useAssistantStore(s => s.runQuickActionById);
  const parseTasksFromMessage = useAssistantStore(s => s.parseTasksFromMessage);

  const isThinking =
    status === 'thinking' || status === 'streaming';

  const send = useCallback(
    async (content?: string) => {
      const text = content ?? inputDraft;
      await sendMessage(text);
    },
    [inputDraft, sendMessage],
  );

  const runQuickAction = useCallback(
    async (id: QuickActionId) => {
      await runQuickActionById(id);
    },
    [runQuickActionById],
  );

  return {
    messages,
    status,
    inputDraft,
    streamingMessageId,
    error,
    personalityBanner,
    isThinking,
    setInputDraft,
    send,
    runQuickAction,
    parseTasksFromMessage,
  };
}
