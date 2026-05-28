import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ContextMemoryProfile, DailyInsight, TimelineEvent } from '../types';

const KEYS = {
  profile: '@lifepilot/context/profile',
  insights: '@lifepilot/context/insights',
  timeline: '@lifepilot/context/timeline',
} as const;

const EMPTY_PROFILE: ContextMemoryProfile = {
  workPatterns: {},
  distractionTrends: {},
  productiveHours: [],
  recurringBehaviors: [],
  lastUpdated: Date.now(),
};

class ContextMemoryStore {
  async loadProfile(): Promise<ContextMemoryProfile> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.profile);
      return raw ? { ...EMPTY_PROFILE, ...JSON.parse(raw) } : { ...EMPTY_PROFILE };
    } catch {
      return { ...EMPTY_PROFILE };
    }
  }

  async saveProfile(profile: ContextMemoryProfile): Promise<void> {
    await AsyncStorage.setItem(KEYS.profile, JSON.stringify(profile));
  }

  async loadInsights(): Promise<DailyInsight[]> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.insights);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  async saveInsight(insight: DailyInsight): Promise<void> {
    const existing = await this.loadInsights();
    const filtered = existing.filter(i => i.date !== insight.date);
    const next = [insight, ...filtered].slice(0, 14);
    await AsyncStorage.setItem(KEYS.insights, JSON.stringify(next));
  }

  async loadTimeline(): Promise<TimelineEvent[]> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.timeline);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  async appendTimeline(event: TimelineEvent): Promise<void> {
    const existing = await this.loadTimeline();
    const next = [event, ...existing].slice(0, 100);
    await AsyncStorage.setItem(KEYS.timeline, JSON.stringify(next));
  }
}

export const contextMemoryStore = new ContextMemoryStore();
