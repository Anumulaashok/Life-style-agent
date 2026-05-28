import { useEffect, useState } from 'react';

import { initializeAgents } from '../agents/setup';
import { initializeAI } from '../ai/setup';
import { useApprovalStore } from '../store/approvalStore';
import { useAssistantStore } from '../store/assistantStore';
import { useLifeOSStore } from '../store/lifeOSStore';
import { useOverlayStore } from '../store/overlayStore';
import { useAdaptiveStore } from '../store/adaptiveStore';
import { useExecutionStore } from '../store/executionStore';
import { useActionMemoryStore } from '../store/actionMemoryStore';
import { useTaskStore } from '../store/taskStore';

export function useAIInitialization() {
  const [ready, setReady] = useState(false);
  const hydrateAssistant = useAssistantStore(s => s.hydrate);
  const hydrateTasks = useTaskStore(s => s.hydrate);
  const hydrateApprovals = useApprovalStore(s => s.hydrate);
  const hydrateLifeOS = useLifeOSStore(s => s.hydrate);
  const hydrateOverlay = useOverlayStore(s => s.hydrate);
  const hydrateExecution = useExecutionStore(s => s.hydrate);
  const hydrateAdaptive = useAdaptiveStore(s => s.hydrate);
  const hydrateActionMemory = useActionMemoryStore(s => s.hydrate);
  const addSystemWelcome = useAssistantStore(s => s.addSystemWelcome);

  useEffect(() => {
    initializeAI();
    void initializeAgents();

    Promise.all([
      hydrateAssistant(),
      hydrateTasks(),
      hydrateApprovals(),
      hydrateLifeOS(),
      hydrateOverlay(),
      hydrateExecution(),
      hydrateAdaptive(),
      hydrateActionMemory(),
    ])
      .then(() => {
        addSystemWelcome();
        setReady(true);
      })
      .catch(() => setReady(true));
  }, [
    hydrateAssistant,
    hydrateTasks,
    hydrateApprovals,
    hydrateLifeOS,
    hydrateOverlay,
    hydrateExecution,
    hydrateAdaptive,
    hydrateActionMemory,
    addSystemWelcome,
  ]);

  return { ready };
}
