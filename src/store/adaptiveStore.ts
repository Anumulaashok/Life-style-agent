import { create } from 'zustand';

import type { CollaborationSession } from '../agents/collaboration/AgentCollaborationLayer';
import type { WeeklyProductivityReport } from '../analytics/AnalyticsReportingEngine';
import type { CoachingMode, CoachingNudge } from '../coaching/BehavioralCoachingEngine';
import { behavioralCoachingEngine } from '../coaching/BehavioralCoachingEngine';
import type { AdaptiveOSSnapshot } from '../intelligence/adaptive/AdaptiveIntelligenceEngine';
import { adaptiveIntelligenceEngine } from '../intelligence/adaptive/AdaptiveIntelligenceEngine';
import { adaptiveOSEngine } from '../lifeos/AdaptiveOSEngine';
import { analyticsReportingEngine } from '../analytics/AnalyticsReportingEngine';
import { agentCollaborationLayer } from '../agents/collaboration/AgentCollaborationLayer';
import type { MemoryTimelineEntry } from '../memory/AdvancedMemoryGraph';
import { advancedMemoryGraph } from '../memory/AdvancedMemoryGraph';
import { pluginRegistry } from '../plugins/PluginRegistry';
import type { PluginDefinition } from '../plugins/types';
import { useContextStore } from './contextStore';
import { useTaskStore } from './taskStore';

interface AdaptiveState {
  snapshot: AdaptiveOSSnapshot | null;
  coachingNudges: CoachingNudge[];
  coachingMode: CoachingMode;
  analyticsReport: WeeklyProductivityReport | null;
  collaborationSessions: CollaborationSession[];
  memoryTimeline: MemoryTimelineEntry[];
  plugins: PluginDefinition[];
  isLoading: boolean;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  refresh: () => Promise<void>;
  setCoachingMode: (mode: CoachingMode) => Promise<void>;
  generateReport: () => Promise<void>;
  runCollaboration: (topic: string) => Promise<void>;
  searchMemory: (query: string) => string;
}

export const useAdaptiveStore = create<AdaptiveState>((set, get) => ({
  snapshot: null,
  coachingNudges: [],
  coachingMode: 'motivational',
  analyticsReport: null,
  collaborationSessions: [],
  memoryTimeline: [],
  plugins: [],
  isLoading: false,
  hydrated: false,

  hydrate: async () => {
    await adaptiveOSEngine.initialize();
    const plugins = pluginRegistry.getPlugins();
    const timeline = advancedMemoryGraph.getTimeline();
    const report = analyticsReportingEngine.getLatest();
    const sessions = agentCollaborationLayer.getRecentSessions();
    set({
      plugins,
      memoryTimeline: timeline,
      analyticsReport: report,
      collaborationSessions: sessions,
      coachingMode: behavioralCoachingEngine.getMode(),
      hydrated: true,
    });
    await get().refresh();
  },

  refresh: async () => {
    set({ isLoading: true });
    try {
      const snapshot = await adaptiveOSEngine.refresh();
      const tasks = useTaskStore.getState().tasks;
      const completedToday = tasks.filter(
        t => t.completed && Date.now() - t.createdAt < 86_400_000,
      ).length;

      const coachingNudges = behavioralCoachingEngine.generateNudges({
        focusScore: snapshot.productivityScore,
        tasksCompletedToday: completedToday,
        scrollEvents: useContextStore.getState().snapshot?.foregroundApp?.scrollEventCount ?? 0,
      });

      set({
        snapshot,
        coachingNudges,
        memoryTimeline: advancedMemoryGraph.getTimeline(),
      });
    } finally {
      set({ isLoading: false });
    }
  },

  setCoachingMode: async mode => {
    await behavioralCoachingEngine.setMode(mode);
    set({ coachingMode: mode });
    await get().refresh();
  },

  generateReport: async () => {
    const report = await adaptiveOSEngine.generateAnalyticsReport();
    set({ analyticsReport: report });
  },

  runCollaboration: async topic => {
    const session = await adaptiveOSEngine.runAgentCollaboration(topic);
    set({ collaborationSessions: agentCollaborationLayer.getRecentSessions() });
    void session;
  },

  searchMemory: query => {
    const result = adaptiveOSEngine.semanticMemorySearch(query);
    return result.summary;
  },
}));
