import { useEffect } from 'react';

import { platformEngine } from '../lifeos/PlatformEngine';
import { overlayMiniOS } from '../overlay/OverlayMiniOS';
import { useCloudStore } from '../store/cloudStore';
import { useOverlayStore } from '../store/overlayStore';

export function usePlatform() {
  const session = useCloudStore(s => s.session);
  const sync = useCloudStore(s => s.sync);
  const lastSyncAt = useCloudStore(s => s.lastSyncAt);
  const onboardingComplete = useOverlayStore(s => s.onboardingComplete);
  const nativeOverlayActive = useOverlayStore(s => s.nativeOverlayActive);

  useEffect(() => {
    void platformEngine.initialize();
  }, []);

  useEffect(() => {
    if (onboardingComplete && nativeOverlayActive) {
      overlayMiniOS.refresh();
    }
  }, [onboardingComplete, nativeOverlayActive]);

  useEffect(() => {
    if (session) {
      const interval = setInterval(() => void sync(), 5 * 60_000);
      return () => clearInterval(interval);
    }
  }, [session, sync]);

  return { session, lastSyncAt, sync };
}
