import { agentRuntime } from '../runtime/AgentRuntime';
import { marketplaceService } from '../marketplace/MarketplaceService';
import { integrationHub } from '../integrations/IntegrationHub';
import { goalPlanningEngine } from '../goals/GoalPlanningEngine';
import { relationshipEngine } from '../relationship/RelationshipEngine';
import { featureFlags } from '../platform/FeatureFlags';
import { adaptiveOSEngine } from './AdaptiveOSEngine';
import { cloudSyncEngine } from '../cloud/CloudSyncEngine';
import { useCloudStore } from '../store/cloudStore';
import { subscriptionManager } from '../monetization/SubscriptionManager';
import { analytics } from '../platform/analytics/AnalyticsService';

let ready = false;

export class PlatformEngine {
  async initialize(): Promise<void> {
    if (ready) return;

    await Promise.all([
      adaptiveOSEngine.initialize(),
      agentRuntime.hydrate(),
      marketplaceService.hydrate(),
      integrationHub.hydrate(),
      goalPlanningEngine.hydrate(),
      relationshipEngine.hydrate(),
      featureFlags.hydrate(),
      subscriptionManager.hydrate(),
      useCloudStore.getState().hydrate(),
    ]);

    if (featureFlags.isEnabled('cloudSync')) {
      const session = useCloudStore.getState().session;
      if (session) {
        void cloudSyncEngine.fullSync().catch(() => {});
      }
    }

    ready = true;
    analytics.track('app_open', { step: 10, source: 'platform_engine' });
  }
}

export const platformEngine = new PlatformEngine();
