export type SubscriptionTier = 'free' | 'pro' | 'enterprise';

export type PremiumAgentId =
  | 'executive_coach'
  | 'deep_research'
  | 'code_architect'
  | 'wellness_therapist';

export interface SubscriptionPlan {
  id: SubscriptionTier;
  name: string;
  priceMonthly: number;
  features: string[];
  agentLimit: number;
  cloudSync: boolean;
  priorityAI: boolean;
}

export interface PluginDefinition {
  id: string;
  name: string;
  description: string;
  author: string;
  tier: SubscriptionTier;
  enabled: boolean;
}

export interface CloudSyncConfig {
  enabled: boolean;
  lastSyncAt: number | null;
  syncTargets: ('tasks' | 'memory' | 'plans' | 'conversations')[];
}
