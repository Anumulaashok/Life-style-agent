import { createId } from '../ai/utils/id';
import { adaptiveLearningEngine } from '../learning/AdaptiveLearningEngine';
import type { ProductivityPrediction } from '../prediction/types';
import type { AutomationSuggestion } from '../intelligence/suggestions/AutomationSuggestionEngine';

export interface PersonalizedRecommendation {
  id: string;
  category: 'workflow' | 'focus' | 'health' | 'schedule' | 'coding';
  title: string;
  body: string;
  priority: number;
  workflowId?: string;
}

export class PersonalizationEngine {
  buildRecommendations(
    predictions: ProductivityPrediction[],
    existingSuggestions: AutomationSuggestion[],
  ): PersonalizedRecommendation[] {
    const recs: PersonalizedRecommendation[] = [];
    const productiveHours = adaptiveLearningEngine.getProductiveHours();

    predictions.forEach(p => {
      recs.push({
        id: p.id,
        category:
          p.type === 'burnout'
            ? 'health'
            : p.type === 'focus_window'
              ? 'focus'
              : 'schedule',
        title: p.title,
        body: p.message,
        priority: p.severity === 'critical' ? 10 : p.severity === 'warning' ? 7 : 4,
        workflowId: p.suggestedAction,
      });
    });

    if (productiveHours.length >= 3) {
      recs.push({
        id: createId('rec'),
        category: 'coding',
        title: 'Coding sprint window',
        body: `Schedule backend work around ${productiveHours.slice(0, 2).join(':00 & ')}:00 when you focus best.`,
        priority: 6,
        workflowId: 'focus_session',
      });
    }

    const patterns = adaptiveLearningEngine.getProfile().patterns;
    const slackAfterCode = patterns.find(p =>
      p.label.includes('com.Slack') && p.label.includes('development'),
    );
    if (slackAfterCode) {
      recs.push({
        id: createId('rec'),
        category: 'workflow',
        title: 'Auto Slack summary',
        body: 'You often open Slack after coding. Create an auto-summary workflow?',
        priority: 8,
        workflowId: 'morning_planning',
      });
    }

    existingSuggestions.forEach(s => {
      recs.push({
        id: s.id,
        category: 'workflow',
        title: s.title,
        body: s.reason ?? s.description,
        priority: 5,
        workflowId: s.workflowId,
      });
    });

    return recs.sort((a, b) => b.priority - a.priority).slice(0, 12);
  }
}

export const personalizationEngine = new PersonalizationEngine();
