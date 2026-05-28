import AsyncStorage from '@react-native-async-storage/async-storage';

import { env } from '../config/env';

import type {
  CloudSyncConfig,
  PluginDefinition,
  PremiumAgentId,
  SubscriptionPlan,
  SubscriptionTier,
} from './types';

const TIER_KEY = '@lifepilot/subscription_tier_v1';
const PLUGINS_KEY = '@lifepilot/plugins_v1';
const SYNC_KEY = '@lifepilot/cloud_sync_v1';
const API_USAGE_KEY = '@lifepilot/api_usage_v1';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'LifePilot Free',
    priceMonthly: 0,
    features: ['Core assistant', '3 automations', 'Local memory', 'Basic insights'],
    agentLimit: 2,
    cloudSync: false,
    priorityAI: false,
  },
  {
    id: 'pro',
    name: 'LifePilot Pro',
    priceMonthly: 9.99,
    features: [
      'All specialist agents',
      'Unlimited automations',
      'Cloud sync',
      'Priority Gemini routing',
      'Advanced analytics',
    ],
    agentLimit: 10,
    cloudSync: true,
    priorityAI: true,
  },
  {
    id: 'enterprise',
    name: 'LifePilot Enterprise',
    priceMonthly: 29.99,
    features: [
      'Team workspaces',
      'Custom agents',
      'Plugin marketplace',
      'SSO & admin',
      'Dedicated support',
    ],
    agentLimit: 99,
    cloudSync: true,
    priorityAI: true,
  },
];

const PREMIUM_AGENTS: Record<
  PremiumAgentId,
  { name: string; requiredTier: SubscriptionTier }
> = {
  executive_coach: { name: 'Executive Coach', requiredTier: 'pro' },
  deep_research: { name: 'Deep Research', requiredTier: 'pro' },
  code_architect: { name: 'Code Architect', requiredTier: 'pro' },
  wellness_therapist: { name: 'Wellness Therapist', requiredTier: 'enterprise' },
};

const DEFAULT_PLUGINS: PluginDefinition[] = [
  {
    id: 'notion_sync',
    name: 'Notion Sync',
    description: 'Sync tasks and notes with Notion',
    author: 'LifePilot',
    tier: 'pro',
    enabled: false,
  },
  {
    id: 'calendar_pro',
    name: 'Calendar Pro',
    description: 'Advanced calendar automation',
    author: 'LifePilot',
    tier: 'pro',
    enabled: false,
  },
  {
    id: 'slack_digest',
    name: 'Slack Digest',
    description: 'AI summaries of Slack channels',
    author: 'Community',
    tier: 'enterprise',
    enabled: false,
  },
];

const TIER_RANK: Record<SubscriptionTier, number> = {
  free: 0,
  pro: 1,
  enterprise: 2,
};

export interface ApiUsageSnapshot {
  monthKey: string;
  requestCount: number;
  tokenEstimate: number;
  limit: number;
}

export class SubscriptionManager {
  private tier: SubscriptionTier = 'free';
  private plugins: PluginDefinition[] = [...DEFAULT_PLUGINS];
  private apiUsage: ApiUsageSnapshot = {
    monthKey: '',
    requestCount: 0,
    tokenEstimate: 0,
    limit: 500,
  };
  private cloudSync: CloudSyncConfig = {
    enabled: false,
    lastSyncAt: null,
    syncTargets: ['tasks', 'memory', 'plans'],
  };

  async hydrate(): Promise<void> {
    try {
      const [tierRaw, pluginsRaw, syncRaw, usageRaw] = await Promise.all([
        AsyncStorage.getItem(TIER_KEY),
        AsyncStorage.getItem(PLUGINS_KEY),
        AsyncStorage.getItem(SYNC_KEY),
        AsyncStorage.getItem(API_USAGE_KEY),
      ]);
      if (tierRaw) this.tier = tierRaw as SubscriptionTier;
      else if (env.subscriptionTierDev) this.tier = env.subscriptionTierDev;
      if (pluginsRaw) this.plugins = JSON.parse(pluginsRaw);
      if (syncRaw) this.cloudSync = JSON.parse(syncRaw);
      else if (env.cloudSyncEnabled) {
        this.cloudSync.enabled = env.cloudSyncEnabled;
      }
      if (usageRaw) this.apiUsage = JSON.parse(usageRaw);
      this.applyTierLimits();
    } catch {
      // ignore
    }
  }

  getTier(): SubscriptionTier {
    return this.tier;
  }

  getPlan(): SubscriptionPlan {
    return SUBSCRIPTION_PLANS.find(p => p.id === this.tier) ?? SUBSCRIPTION_PLANS[0]!;
  }

  getPlugins(): PluginDefinition[] {
    return [...this.plugins];
  }

  getCloudSync(): CloudSyncConfig {
    return { ...this.cloudSync };
  }

  getApiUsage(): ApiUsageSnapshot {
    return { ...this.apiUsage };
  }

  async recordApiUsage(tokensEstimate = 1): Promise<boolean> {
    const monthKey = new Date().toISOString().slice(0, 7);
    if (this.apiUsage.monthKey !== monthKey) {
      this.apiUsage = {
        monthKey,
        requestCount: 0,
        tokenEstimate: 0,
        limit: this.apiUsage.limit,
      };
    }
    this.apiUsage.requestCount += 1;
    this.apiUsage.tokenEstimate += tokensEstimate;
    await AsyncStorage.setItem(API_USAGE_KEY, JSON.stringify(this.apiUsage));
    return this.apiUsage.requestCount <= this.apiUsage.limit;
  }

  private applyTierLimits(): void {
    const limits: Record<SubscriptionTier, number> = {
      free: 500,
      pro: 10_000,
      enterprise: 100_000,
    };
    this.apiUsage.limit = limits[this.tier];
  }

  async setTier(tier: SubscriptionTier): Promise<void> {
    this.tier = tier;
    this.applyTierLimits();
    await AsyncStorage.setItem(TIER_KEY, tier);
    if (tier === 'free') {
      this.cloudSync.enabled = false;
      await this.persistSync();
    }
  }

  canUseAgent(agentId: PremiumAgentId): boolean {
    const agent = PREMIUM_AGENTS[agentId];
    return TIER_RANK[this.tier] >= TIER_RANK[agent.requiredTier];
  }

  canEnablePlugin(pluginId: string): boolean {
    const plugin = this.plugins.find(p => p.id === pluginId);
    if (!plugin) return false;
    return TIER_RANK[this.tier] >= TIER_RANK[plugin.tier];
  }

  async togglePlugin(pluginId: string, enabled: boolean): Promise<boolean> {
    const plugin = this.plugins.find(p => p.id === pluginId);
    if (!plugin) return false;
    if (enabled && !this.canEnablePlugin(pluginId)) return false;

    plugin.enabled = enabled;
    await AsyncStorage.setItem(PLUGINS_KEY, JSON.stringify(this.plugins));
    return true;
  }

  async setCloudSyncEnabled(enabled: boolean): Promise<boolean> {
    const plan = this.getPlan();
    if (enabled && !plan.cloudSync) return false;
    this.cloudSync.enabled = enabled;
    await this.persistSync();
    return true;
  }

  async markSynced(): Promise<void> {
    this.cloudSync.lastSyncAt = Date.now();
    await this.persistSync();
  }

  private async persistSync(): Promise<void> {
    await AsyncStorage.setItem(SYNC_KEY, JSON.stringify(this.cloudSync));
  }
}

export const subscriptionManager = new SubscriptionManager();
