import { useEffect } from 'react';

import { adaptiveIntelligenceEngine } from '../intelligence/adaptive/AdaptiveIntelligenceEngine';
import { useAdaptiveStore } from '../store/adaptiveStore';

export function useAdaptiveOS() {
  const hydrate = useAdaptiveStore(s => s.hydrate);
  const refresh = useAdaptiveStore(s => s.refresh);
  const snapshot = useAdaptiveStore(s => s.snapshot);
  const isLoading = useAdaptiveStore(s => s.isLoading);

  useEffect(() => {
    void hydrate();
    const interval = setInterval(() => {
      void refresh();
    }, 5 * 60_000);
    return () => clearInterval(interval);
  }, [hydrate, refresh]);

  return {
    snapshot,
    isLoading,
    refresh,
    predictNextAction: () => adaptiveIntelligenceEngine.predictNextAction(),
  };
}
