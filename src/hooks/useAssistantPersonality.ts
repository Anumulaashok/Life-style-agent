import { useEffect } from 'react';

import { useAssistantStore } from '../store/assistantStore';

const ROTATION_MS = 12000;

export function useAssistantPersonality() {
  const refreshPersonalityBanner = useAssistantStore(
    state => state.refreshPersonalityBanner,
  );
  const panelState = useAssistantStore(state => state.panelState);

  useEffect(() => {
    if (panelState !== 'minimized') {
      return;
    }

    const interval = setInterval(refreshPersonalityBanner, ROTATION_MS);
    return () => clearInterval(interval);
  }, [panelState, refreshPersonalityBanner]);
}
