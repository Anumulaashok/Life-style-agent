import { useCallback } from 'react';

import type { QuickActionId } from '../ai/prompts/quickActions';
import { useAssistantStore } from '../store/assistantStore';
import { useProactiveStore } from '../store/proactiveStore';

export function useProactiveSuggestions() {
  const activeCard = useProactiveStore(s => s.activeCard);
  const dismissCard = useProactiveStore(s => s.dismissCard);
  const bubblePulse = useProactiveStore(s => s.bubblePulse);

  const expandPanel = useAssistantStore(s => s.expandPanel);
  const runQuickActionById = useAssistantStore(s => s.runQuickActionById);

  const handleAction = useCallback(
    async (actionId?: string) => {
      switch (actionId) {
        case 'focus_mode':
          await runQuickActionById('focus_mode' as QuickActionId);
          expandPanel();
          break;
        case 'open_panel':
          expandPanel();
          break;
        case 'open_tasks':
          expandPanel();
          await runQuickActionById('summarize_tasks' as QuickActionId);
          break;
        case 'break_ack':
          dismissCard();
          break;
        default:
          expandPanel();
      }
      dismissCard();
    },
    [dismissCard, expandPanel, runQuickActionById],
  );

  return {
    activeCard,
    bubblePulse,
    dismissCard,
    handleAction,
  };
}
