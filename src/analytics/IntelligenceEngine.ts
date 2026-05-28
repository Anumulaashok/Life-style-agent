import { analyticsReportingEngine } from './AnalyticsReportingEngine';
import { adaptiveLearningEngine } from '../learning/AdaptiveLearningEngine';
import { predictiveProductivityEngine } from '../prediction/PredictiveProductivityEngine';
import { useTaskStore } from '../store/taskStore';
import { useContextStore } from '../store/contextStore';

export interface IntelligenceReport {
  weekly: Awaited<ReturnType<typeof analyticsReportingEngine.generateWeeklyReport>> | null;
  workload: ReturnType<typeof predictiveProductivityEngine.forecastWorkload>;
  productiveHours: number[];
  optimizations: string[];
  generatedAt: number;
}

export class IntelligenceEngine {
  async generateFullReport(): Promise<IntelligenceReport> {
    const tasks = useTaskStore.getState().tasks;
    const focusScore = useContextStore.getState().analysis?.focusScore ?? 50;
    const weekly = await analyticsReportingEngine.generateWeeklyReport();
    const workload = predictiveProductivityEngine.forecastWorkload(
      tasks.filter(t => !t.completed),
      focusScore,
    );

    const optimizations: string[] = [];
    if (workload.recommendedReprioritize) {
      optimizations.push('Reprioritize tasks — workload may spill into tomorrow');
    }
    const hours = adaptiveLearningEngine.getProductiveHours();
    if (hours.length >= 2) {
      optimizations.push(`Batch deep work around ${hours[0]}:00–${hours[1]}:00`);
    }
    optimizations.push('Enable focus mode during coding sessions');
    optimizations.push('Review marketplace packs for recurring automations');

    return {
      weekly,
      workload,
      productiveHours: hours,
      optimizations,
      generatedAt: Date.now(),
    };
  }
}

export const intelligenceEngine = new IntelligenceEngine();
