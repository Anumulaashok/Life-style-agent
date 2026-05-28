import { create } from 'zustand';

import { contextEngine } from '../context/ContextEngine';
import type {
  ContextSnapshot,
  DailyInsight,
  PermissionsStatus,
  ProactiveSuggestion,
  TimelineEvent,
} from '../context/types';
import type { ProductivityAnalysis } from '../context/analyzers/ProductivityAnalyzer';
import { contextBridge } from '../services/contextBridge';
import { contextMemoryStore } from '../context/memory/ContextMemoryStore';

interface ContextState {
  snapshot: ContextSnapshot | null;
  analysis: ProductivityAnalysis | null;
  permissions: PermissionsStatus;
  insights: DailyInsight[];
  timeline: TimelineEvent[];
  isRunning: boolean;

  hydrate: () => Promise<void>;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  refreshPermissions: () => Promise<void>;
  refresh: () => Promise<void>;
  setProactiveSuggestions: (suggestions: ProactiveSuggestion[]) => void;
  proactiveSuggestions: ProactiveSuggestion[];
}

let unsubscribeContext: (() => void) | null = null;

export const useContextStore = create<ContextState>((set, get) => ({
  snapshot: null,
  analysis: null,
  permissions: {
    notificationListener: false,
    accessibility: false,
    usageStats: false,
  },
  insights: [],
  timeline: [],
  isRunning: false,
  proactiveSuggestions: [],

  hydrate: async () => {
    const [insights, timeline] = await Promise.all([
      contextMemoryStore.loadInsights(),
      contextMemoryStore.loadTimeline(),
    ]);
    set({ insights, timeline });
    await get().refreshPermissions();
  },

  start: async () => {
    if (get().isRunning) {
      return;
    }
    unsubscribeContext = contextEngine.subscribe(({ snapshot, suggestions, analysis }) => {
      set({
        snapshot,
        analysis,
        proactiveSuggestions: suggestions,
      });
    });
    await contextEngine.start();
    set({ isRunning: true });
  },

  stop: async () => {
    unsubscribeContext?.();
    unsubscribeContext = null;
    await contextEngine.stop();
    set({ isRunning: false });
  },

  refreshPermissions: async () => {
    const permissions = await contextBridge.getPermissionsStatus();
    set({ permissions });
  },

  refresh: async () => {
    const snap = await contextEngine.refresh();
    if (snap) {
      set({ snapshot: snap });
    }
  },

  setProactiveSuggestions: proactiveSuggestions => set({ proactiveSuggestions }),
}));
