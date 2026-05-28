import { useEffect } from 'react';

import { useLifeOSStore } from '../store/lifeOSStore';
import { useContextStore } from '../store/contextStore';

export function useLifeOS() {
  const hydrate = useLifeOSStore(s => s.hydrate);
  const refresh = useLifeOSStore(s => s.refresh);
  const plan = useLifeOSStore(s => s.plan);
  const suggestions = useLifeOSStore(s => s.suggestions);
  const performance = useLifeOSStore(s => s.performance);
  const personalityMode = useLifeOSStore(s => s.personalityMode);
  const weeklyReport = useLifeOSStore(s => s.weeklyReport);
  const insights = useLifeOSStore(s => s.insights);
  const isLoading = useLifeOSStore(s => s.isLoading);
  const analysis = useContextStore(s => s.analysis);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (analysis) {
      void refresh();
    }
  }, [analysis?.focusScore, refresh]);

  return {
    plan,
    suggestions,
    performance,
    personalityMode,
    weeklyReport,
    insights,
    isLoading,
    refresh,
    setPersonalityMode: useLifeOSStore.getState().setPersonalityMode,
    generatePlan: useLifeOSStore.getState().generatePlan,
    generateWeeklyReport: useLifeOSStore.getState().generateWeeklyReport,
  };
}
