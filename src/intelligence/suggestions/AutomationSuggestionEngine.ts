import { createId } from '../../ai/utils/id';
import type { WorkflowDefinition } from '../../workflows/definitions';
import { WORKFLOWS } from '../../workflows/definitions';
import type { DailyInsight } from '../../context/types';
import type { DailyPlan } from '../../planning/types';

export interface AutomationSuggestion {
  id: string;
  workflowId?: string;
  title: string;
  description: string;
  reason: string;
  confidence: number;
  category: 'routine' | 'focus' | 'productivity' | 'wellness';
}

export class AutomationSuggestionEngine {
  suggest(
    context: {
      focusScore: number;
      distractionMinutes: number;
      plan: DailyPlan | null;
      insights: DailyInsight[];
      existingWorkflowIds: string[];
    },
  ): AutomationSuggestion[] {
    const suggestions: AutomationSuggestion[] = [];
    const { focusScore, distractionMinutes, plan, insights, existingWorkflowIds } =
      context;

    const available = WORKFLOWS.filter(
      w => !existingWorkflowIds.includes(w.id),
    );

    if (focusScore < 50 && !existingWorkflowIds.includes('focus_session')) {
      suggestions.push(this.fromWorkflow(
        WORKFLOWS.find(w => w.id === 'focus_session')!,
        'Low focus detected — a focus session could reset momentum',
        0.85,
        'focus',
      ));
    }

    if (distractionMinutes > 90) {
      suggestions.push({
        id: createId('suggest'),
        title: 'Distraction Shield Routine',
        description: 'Auto-start focus mode when distraction apps exceed 30m',
        reason: `${distractionMinutes}m distraction time today`,
        confidence: 0.78,
        category: 'focus',
      });
    }

    const morningHour = new Date().getHours();
    if (morningHour < 11 && !existingWorkflowIds.includes('morning_planning')) {
      const morning = WORKFLOWS.find(w => w.id === 'morning_planning');
      if (morning) {
        suggestions.push(this.fromWorkflow(
          morning,
          'Morning window — plan your day proactively',
          0.9,
          'routine',
        ));
      }
    }

    if (morningHour >= 17 && !existingWorkflowIds.includes('end_of_day')) {
      const eod = WORKFLOWS.find(w => w.id === 'end_of_day');
      if (eod) {
        suggestions.push(this.fromWorkflow(
          eod,
          'Wrap up with an end-of-day summary',
          0.82,
          'productivity',
        ));
      }
    }

    if (plan && plan.workloadScore > 80) {
      suggestions.push({
        id: createId('suggest'),
        title: 'Workload Balancer',
        description: 'Auto-defer low-priority tasks when workload exceeds 80%',
        reason: `Workload at ${plan.workloadScore}%`,
        confidence: 0.75,
        category: 'productivity',
      });
    }

    if (insights.length > 0 && insights[0]!.focusScore < 55) {
      suggestions.push({
        id: createId('suggest'),
        title: 'Recovery Break Automation',
        description: 'Schedule 10m breaks every 90m during low-focus days',
        reason: 'Focus trending below baseline',
        confidence: 0.7,
        category: 'wellness',
      });
    }

    for (const wf of available.slice(0, 2)) {
      if (!suggestions.some(s => s.workflowId === wf.id)) {
        suggestions.push(this.fromWorkflow(
          wf,
          `Try "${wf.name}" based on your patterns`,
          0.6,
          'routine',
        ));
      }
    }

    return suggestions
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 6);
  }

  private fromWorkflow(
    workflow: WorkflowDefinition,
    reason: string,
    confidence: number,
    category: AutomationSuggestion['category'],
  ): AutomationSuggestion {
    return {
      id: createId('suggest'),
      workflowId: workflow.id,
      title: workflow.name,
      description: workflow.description,
      reason,
      confidence,
      category,
    };
  }
}

export const automationSuggestionEngine = new AutomationSuggestionEngine();
