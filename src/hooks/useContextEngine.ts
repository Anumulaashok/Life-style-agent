import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useContextStore } from '../store/contextStore';
import { useOverlayStore } from '../store/overlayStore';
import { usePrivacyStore } from '../store/privacyStore';
import { useProactiveStore } from '../store/proactiveStore';

export function useContextEngine() {
  const hydrateContext = useContextStore(s => s.hydrate);
  const start = useContextStore(s => s.start);
  const stop = useContextStore(s => s.stop);
  const snapshot = useContextStore(s => s.snapshot);
  const analysis = useContextStore(s => s.analysis);
  const permissions = useContextStore(s => s.permissions);
  const insights = useContextStore(s => s.insights);
  const timeline = useContextStore(s => s.timeline);
  const proactiveSuggestions = useContextStore(s => s.proactiveSuggestions);
  const refreshPermissions = useContextStore(s => s.refreshPermissions);

  const privacyHydrated = usePrivacyStore(s => s.hydrated);
  const monitoringEnabled = usePrivacyStore(s => s.monitoringEnabled);
  const hydratePrivacy = usePrivacyStore(s => s.hydrate);

  const showCard = useProactiveStore(s => s.showCard);

  useEffect(() => {
    void hydratePrivacy();
    void hydrateContext();
  }, [hydratePrivacy, hydrateContext]);

  const onboardingComplete = useOverlayStore(s => s.onboardingComplete);

  useEffect(() => {
    if (
      Platform.OS !== 'android' ||
      !privacyHydrated ||
      !monitoringEnabled ||
      !onboardingComplete
    ) {
      return;
    }

    void start();
    return () => {
      void stop();
    };
  }, [privacyHydrated, monitoringEnabled, onboardingComplete, start, stop]);

  useEffect(() => {
    if (proactiveSuggestions.length > 0) {
      showCard(proactiveSuggestions[0]);
    }
  }, [proactiveSuggestions, showCard]);

  return {
    snapshot,
    analysis,
    permissions,
    insights,
    timeline,
    proactiveSuggestions,
    refreshPermissions,
    isSupported: Platform.OS === 'android',
  };
}
