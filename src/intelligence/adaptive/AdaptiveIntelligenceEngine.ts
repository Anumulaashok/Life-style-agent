import { adaptiveLearningEngine } from '../../learning/AdaptiveLearningEngine';
import { predictiveProductivityEngine } from '../../prediction/PredictiveProductivityEngine';
import { personalizationEngine } from '../../personalization/PersonalizationEngine';
import { automationSuggestionEngine } from '../suggestions/AutomationSuggestionEngine';
import { behavioralIntelligence } from '../behavior/BehavioralIntelligence';
import { planningEngine } from '../../planning/AutonomousPlanningEngine';
import { useContextStore } from '../../store/contextStore';
import { useTaskStore } from '../../store/taskStore';
import type { PersonalizedRecommendation } from '../../personalization/PersonalizationEngine';
import type { ProductivityPrediction } from '../../prediction/types';
import type { LearningProfile } from '../../learning/types';

export interface AdaptiveOSSnapshot {
  learning: LearningProfile;
  predictions: ProductivityPrediction[];
  recommendations: PersonalizedRecommendation[];
  productivityScore: number;
  burnoutRisk: number;
  updatedAt: number;
}

export class AdaptiveIntelligenceEngine {
  private lastSnapshot: AdaptiveOSSnapshot | null = null;

  async hydrate(): Promise<void> {
    await adaptiveLearningEngine.hydrate();
  }

  async refresh(): Promise<AdaptiveOSSnapshot> {
    const tasks = useTaskStore.getState().tasks;
    const analysis = useContextStore.getState().analysis;
    const focusScore = analysis?.focusScore ?? 50;
    const snapshot = useContextStore.getState().snapshot;

    if (snapshot?.foregroundApp) {
      adaptiveLearningEngine.recordAppSession(
        snapshot.foregroundApp.packageName,
        snapshot.foregroundApp.category,
        snapshot.foregroundApp.sessionDurationMs,
      );
    }

    const predictions = predictiveProductivityEngine.predict(tasks, focusScore);
    const plan = planningEngine.getCurrentPlan();
    const insights = behavioralIntelligence.getInsights();
    const existing = automationSuggestionEngine.suggest({
      focusScore,
      distractionMinutes: 0,
      plan,
      insights: insights.map(i => ({
        id: i.id,
        date: new Date().toISOString().slice(0, 10),
        focusScore,
        distractionMinutes: 0,
        workMinutes: 0,
        summary: i.body,
        productiveHours: [],
      })),
      existingWorkflowIds: [],
    });

    const recommendations = personalizationEngine.buildRecommendations(
      predictions,
      existing,
    );

    const burnoutRisk = predictions.some(p => p.type === 'burnout') ? 0.75 : 0.2;

    this.lastSnapshot = {
      learning: adaptiveLearningEngine.getProfile(),
      predictions,
      recommendations,
      productivityScore: focusScore,
      burnoutRisk,
      updatedAt: Date.now(),
    };

    return this.lastSnapshot;
  }

  getLastSnapshot(): AdaptiveOSSnapshot | null {
    return this.lastSnapshot;
  }

  predictNextAction(): string | null {
    const hour = new Date().getHours();
    const routines = adaptiveLearningEngine
      .getProfile()
      .routines.filter(r => Math.abs(r.hourOfDay - hour) <= 1)
      .sort((a, b) => b.confidence - a.confidence);
    return routines[0]?.label ?? null;
  }
}

export const adaptiveIntelligenceEngine = new AdaptiveIntelligenceEngine();
