import { agentCollaborationLayer } from '../agents/collaboration/AgentCollaborationLayer';
import { analyticsReportingEngine } from '../analytics/AnalyticsReportingEngine';
import { behavioralCoachingEngine } from '../coaching/BehavioralCoachingEngine';
import { adaptiveIntelligenceEngine } from '../intelligence/adaptive/AdaptiveIntelligenceEngine';
import { advancedMemoryGraph } from '../memory/AdvancedMemoryGraph';
import { pluginRegistry } from '../plugins/PluginRegistry';
import { predictiveProductivityEngine } from '../prediction/PredictiveProductivityEngine';
import { backgroundTaskManager } from '../platform/background/BackgroundTaskManager';
import { memoryIndexer } from '../platform/ai/MemoryIndexer';
import { secureMemoryStore } from '../privacy/SecureMemoryStore';
import { useTaskStore } from '../store/taskStore';
import { voiceConversationContext } from '../voice/VoiceConversationContext';

let initialized = false;

export class AdaptiveOSEngine {
  async initialize(): Promise<void> {
    if (initialized) return;

    await Promise.all([
      adaptiveIntelligenceEngine.hydrate(),
      advancedMemoryGraph.hydrate(),
      behavioralCoachingEngine.hydrate(),
      analyticsReportingEngine.hydrate(),
      pluginRegistry.hydrate(),
      voiceConversationContext.hydrate(),
    ]);

    backgroundTaskManager.register({
      id: 'adaptive_refresh',
      intervalMs: 1000 * 60 * 5,
      runInBackground: false,
      fn: () => {
        void adaptiveIntelligenceEngine.refresh();
        void memoryIndexer.rebuild();
      },
    });

    initialized = true;
  }

  async refresh() {
    return adaptiveIntelligenceEngine.refresh();
  }

  async runAgentCollaboration(topic: string) {
    const tasks = useTaskStore.getState().tasks.filter(t => !t.completed);
    const forecast = predictiveProductivityEngine.forecastWorkload(tasks, 50);
    return agentCollaborationLayer.runCollaborativeSession(
      topic,
      forecast,
      tasks.length,
    );
  }

  async generateAnalyticsReport() {
    return analyticsReportingEngine.generateWeeklyReport();
  }

  semanticMemorySearch(query: string) {
    return advancedMemoryGraph.semanticSearch(query);
  }

  async persistSecureProfile(key: string, data: unknown) {
    await secureMemoryStore.set(key, data);
  }
}

export const adaptiveOSEngine = new AdaptiveOSEngine();
