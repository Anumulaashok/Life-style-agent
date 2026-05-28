import AsyncStorage from '@react-native-async-storage/async-storage';

import { cloudApi } from '../cloud/CloudApiClient';
import { subscriptionManager } from '../monetization/SubscriptionManager';
import { BUILTIN_WORKFLOW_PACKS } from './workflowPacks';
import type { WorkflowPack } from './types';

const INSTALLED_KEY = '@lifepilot/installed-packs';

export class MarketplaceService {
  private installed = new Set<string>();

  async hydrate(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(INSTALLED_KEY);
      if (raw) {
        (JSON.parse(raw) as string[]).forEach(id => this.installed.add(id));
      }
    } catch {
      // ignore
    }
  }

  async getPacks(): Promise<WorkflowPack[]> {
    let packs = [...BUILTIN_WORKFLOW_PACKS];
    if (cloudApi.isConfigured) {
      try {
        const remote = (await cloudApi.getMarketplacePacks()) as WorkflowPack[];
        if (remote.length > 0) packs = remote;
      } catch {
        // use local
      }
    }
    return packs.map(p => ({ ...p, installed: this.installed.has(p.id) }));
  }

  async installPack(packId: string): Promise<WorkflowPack | null> {
    const pack = BUILTIN_WORKFLOW_PACKS.find(p => p.id === packId);
    if (!pack) return null;

    const tier = subscriptionManager.getTier();
    if (pack.tier === 'pro' && tier === 'free') {
      throw new Error('Pro subscription required for this pack');
    }

    this.installed.add(packId);
    await AsyncStorage.setItem(INSTALLED_KEY, JSON.stringify([...this.installed]));
    return { ...pack, installed: true };
  }

  getInstalledWorkflowIds(): string[] {
    const ids: string[] = [];
    BUILTIN_WORKFLOW_PACKS.forEach(p => {
      if (this.installed.has(p.id)) ids.push(...p.workflows);
    });
    return [...new Set(ids)];
  }
}

export const marketplaceService = new MarketplaceService();
