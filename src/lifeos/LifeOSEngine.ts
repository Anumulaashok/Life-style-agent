import { behavioralIntelligence } from '../intelligence/behavior/BehavioralIntelligence';
import { emotionalIntelligence } from '../intelligence/emotional/EmotionalIntelligenceLayer';
import { automationSuggestionEngine } from '../intelligence/suggestions/AutomationSuggestionEngine';
import { planningEngine } from '../planning/AutonomousPlanningEngine';
import { analytics } from '../platform/analytics/AnalyticsService';
import { backgroundTaskManager } from '../platform/background/BackgroundTaskManager';
import { batteryOptimizer } from '../platform/battery/BatteryOptimizer';
import { performanceMonitor } from '../platform/monitoring/PerformanceMonitor';
import { responseCache } from '../services/ai/ResponseCache';
import { subscriptionManager } from '../monetization/SubscriptionManager';
import { contextMemoryStore } from '../context/memory/ContextMemoryStore';
import { useContextStore } from '../store/contextStore';
import type { AutomationSuggestion } from '../intelligence/suggestions/AutomationSuggestionEngine';
import type { DailyPlan } from '../planning/types';
import type { WeeklyReport, BehavioralInsight, PerformanceSummary } from '../intelligence/behavior/types';
import type { PersonalityMode } from '../intelligence/emotional/types';

export interface LifeOSState {
  plan: DailyPlan | null;
  suggestions: AutomationSuggestion[];
  weeklyReport: WeeklyReport | null;
  insights: BehavioralInsight[];
  performance: PerformanceSummary | null;
  personalityMode: PersonalityMode;
  hybridRoute: 'cloud' | 'cache' | 'local' | null;
}

class LifeOSEngine {
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private lastAnalysisAt = 0;

  async initialize(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      performanceMonitor.start('lifeos_init');
      await Promise.all([
        planningEngine.hydrate(),
        behavioralIntelligence.hydrate(),
        emotionalIntelligence.hydrate(),
        responseCache.hydrate(),
        subscriptionManager.hydrate(),
      ]);

      this.registerBackgroundTasks();
      this.initialized = true;
      performanceMonitor.end('lifeos_init');
      analytics.track('app_open', { step: 6 });
    })();

    return this.initPromise;
  }

  private registerBackgroundTasks(): void {
    backgroundTaskManager.register({
      id: 'lifeos_plan_refresh',
      intervalMs: 1000 * 60 * 30,
      runInBackground: false,
      fn: () => {
        void this.refreshPlanIfNeeded();
      },
    });

    backgroundTaskManager.register({
      id: 'lifeos_behavior_scan',
      intervalMs: batteryOptimizer.getContextPollIntervalMs(),
      runInBackground: batteryOptimizer.shouldEnableProactivePolling(),
      fn: () => this.runBehaviorAnalysis(),
    });
  }

  refreshPlanIfNeeded(tasks?: Parameters<typeof planningEngine.generateDailyPlan>[0]): DailyPlan | null {
    const existing = planningEngine.getCurrentPlan();
    const today = new Date().toISOString().slice(0, 10);

    if (existing?.date === today) return existing;
    if (!tasks) return existing;

    const focusScore = useContextStore.getState().analysis?.focusScore;
    const plan = planningEngine.generateDailyPlan(tasks, { focusScore });
    analytics.track('plan_generated', { blocks: plan.blocks.length });
    return plan;
  }

  runBehaviorAnalysis(): void {
    if (!batteryOptimizer.shouldRunHeavyAnalysis()) return;
    if (Date.now() - this.lastAnalysisAt < 60_000) return;

    this.lastAnalysisAt = Date.now();
    void this.loadContextData().then(({ insights, timeline }) => {
      behavioralIntelligence.runFullAnalysis(insights, timeline, 0, 0);
    });
  }

  async generateWeeklyReport(
    tasksCompleted: number,
    tasksTotal: number,
  ): Promise<WeeklyReport> {
    const { insights, timeline } = await this.loadContextData();
    return behavioralIntelligence.generateWeeklyReport(
      insights,
      timeline,
      tasksCompleted,
      tasksTotal,
    );
  }

  async getAutomationSuggestions(
    focusScore: number,
    distractionMinutes: number,
    existingWorkflowIds: string[],
  ): Promise<AutomationSuggestion[]> {
    const { insights } = await this.loadContextData();
    return automationSuggestionEngine.suggest({
      focusScore,
      distractionMinutes,
      plan: planningEngine.getCurrentPlan(),
      insights,
      existingWorkflowIds,
    });
  }

  private async loadContextData() {
    const [insights, timeline] = await Promise.all([
      contextMemoryStore.loadInsights(),
      contextMemoryStore.loadTimeline(),
    ]);
    return { insights, timeline };
  }

  async setPersonalityMode(mode: PersonalityMode): Promise<void> {
    await emotionalIntelligence.setMode(mode);
    analytics.track('mode_changed', { mode });
  }

  getStateFromData(
    insights: import('../context/types').DailyInsight[],
    timeline: import('../context/types').TimelineEvent[],
  ): LifeOSState {
    const latest = insights[0];
    const analysis = behavioralIntelligence.runFullAnalysis(
      insights,
      timeline,
      0,
      0,
    );

    return {
      plan: planningEngine.getCurrentPlan(),
      suggestions: [],
      weeklyReport: behavioralIntelligence.getWeeklyReports()[0] ?? null,
      insights: behavioralIntelligence.getInsights(),
      performance: analysis.performance,
      personalityMode: emotionalIntelligence.getMode(),
      hybridRoute: null,
    };
  }

  async getState(): Promise<LifeOSState> {
    const { insights, timeline } = await this.loadContextData();
    return this.getStateFromData(insights, timeline);
  }
}

export const lifeOSEngine = new LifeOSEngine();
