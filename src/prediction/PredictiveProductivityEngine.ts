import { createId } from '../ai/utils/id';
import { adaptiveLearningEngine } from '../learning/AdaptiveLearningEngine';
import { behavioralIntelligence } from '../intelligence/behavior/BehavioralIntelligence';
import type { AITask } from '../store/taskStore';
import type { ProductivityPrediction, WorkloadForecast } from './types';

export class PredictiveProductivityEngine {
  predict(tasks: AITask[], focusScore: number): ProductivityPrediction[] {
    const predictions: ProductivityPrediction[] = [];
    const hour = new Date().getHours();
    const productiveHours = adaptiveLearningEngine.getProductiveHours();
    const active = tasks.filter(t => !t.completed);
    const highPriority = active.filter(t => t.priority === 'high');

    if (hour >= 22 && highPriority.length > 0) {
      predictions.push({
        id: createId('pred'),
        type: 'schedule_shift',
        severity: 'warning',
        title: 'Late-night focus drop',
        message:
          'You usually lose focus after 10 PM. Move interview prep or deep work earlier tomorrow?',
        suggestedAction: 'reprioritize_plan',
        confidence: 0.78,
        createdAt: Date.now(),
      });
    }

    const workload = this.forecastWorkload(active, focusScore);
    if (workload.spilloverRisk) {
      predictions.push({
        id: createId('pred'),
        type: 'overload',
        severity: 'warning',
        title: 'Workload spillover risk',
        message: workload.narrative,
        suggestedAction: 'delegate_or_defer',
        confidence: 0.82,
        createdAt: Date.now(),
      });
    }

    const overdueRisk = active.filter(
      t => t.deadlineHint && /today|tonight|asap/i.test(t.deadlineHint),
    );
    if (overdueRisk.length >= 2) {
      predictions.push({
        id: createId('pred'),
        type: 'deadline_risk',
        severity: 'critical',
        title: 'Deadline pressure',
        message: `${overdueRisk.length} time-sensitive tasks may slip without reprioritization.`,
        suggestedAction: 'open_tasks',
        confidence: 0.85,
        createdAt: Date.now(),
      });
    }

    const burnout = behavioralIntelligence
      .getInsights()
      .find(
        i =>
          i.category === 'wellness' &&
          (i.severity === 'warning' || /burnout|overload|exhaust/i.test(i.title + i.body)),
      );
    if (burnout) {
      predictions.push({
        id: createId('pred'),
        type: 'burnout',
        severity: 'critical',
        title: 'Burnout signal',
        message: burnout.body,
        suggestedAction: 'health_break',
        confidence: 0.75,
        createdAt: Date.now(),
      });
    }

    const nextProductive = productiveHours.find(h => h > hour) ?? productiveHours[0];
    if (nextProductive !== undefined && focusScore < 55) {
      predictions.push({
        id: createId('pred'),
        type: 'focus_window',
        severity: 'info',
        title: 'Optimal focus window',
        message: `Your peak productivity often starts around ${nextProductive}:00. Batch deep work then.`,
        suggestedAction: 'focus_mode',
        confidence: 0.7,
        createdAt: Date.now(),
      });
    }

    const distractions = adaptiveLearningEngine.getLikelyDistractions();
    if (distractions.length > 0 && hour >= 12 && hour <= 18) {
      predictions.push({
        id: createId('pred'),
        type: 'distraction',
        severity: 'info',
        title: 'Predicted distraction',
        message: `Watch for ${distractions[0]} — it often breaks your flow after coding.`,
        suggestedAction: 'focus_mode',
        confidence: 0.65,
        createdAt: Date.now(),
      });
    }

    return predictions;
  }

  forecastWorkload(activeTasks: AITask[], focusScore: number): WorkloadForecast {
    const minutes = activeTasks.reduce((sum, t) => sum + (t.estimatedMinutes ?? 30), 0);
    const score = Math.min(100, Math.round(minutes / 4 + activeTasks.length * 8));
    const spilloverRisk = minutes > 360 || activeTasks.length > 12;
    return {
      score,
      spilloverRisk,
      recommendedReprioritize: spilloverRisk || focusScore < 45,
      narrative: spilloverRisk
        ? 'Your current workload may cause spillover into tomorrow. Consider deferring low-priority items.'
        : 'Workload is manageable for today.',
    };
  }
}

export const predictiveProductivityEngine = new PredictiveProductivityEngine();
