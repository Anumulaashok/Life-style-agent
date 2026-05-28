import { useEffect } from 'react';

import { contextEngine } from '../context/ContextEngine';
import { actionMemoryEngine } from '../memory/actionMemory/ActionMemoryEngine';
import { useActionMemoryStore } from '../store/actionMemoryStore';
import { useOverlayStore } from '../store/overlayStore';

let lastPackage = '';

/**
 * Boots action memory and records high-signal context (app usage).
 */
export function useActionMemory() {
  const hydrate = useActionMemoryStore(s => s.hydrate);
  const refresh = useActionMemoryStore(s => s.refresh);
  const capture = useActionMemoryStore(s => s.capture);
  const onboardingComplete = useOverlayStore(s => s.onboardingComplete);

  useEffect(() => {
    void hydrate();
    const unsubEngine = actionMemoryEngine.subscribe(() => refresh());

    const unsubContext = contextEngine.subscribe(({ snapshot }) => {
      if (!onboardingComplete || !snapshot?.foregroundApp) return;
      const pkg = snapshot.foregroundApp.packageName;
      if (pkg === lastPackage) return;
      lastPackage = pkg;
      capture('app_switch', snapshot.foregroundApp.appName, snapshot.activityType, {
        packageName: pkg,
        category: snapshot.foregroundApp.category,
        durationMs: snapshot.foregroundApp.sessionDurationMs,
      });
    });

    return () => {
      unsubEngine();
      unsubContext();
    };
  }, [capture, hydrate, onboardingComplete, refresh]);
}
