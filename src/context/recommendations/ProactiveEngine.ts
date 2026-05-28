import type { ContextSnapshot, ProactiveSuggestion } from '../types';
import { RecommendationEngine } from './RecommendationEngine';
import { useTaskStore } from '../../store/taskStore';

const MIN_INTERVAL_MS = 3 * 60 * 1000;

class ProactiveEngine {
  private lastEmittedAt = 0;
  private lastReason = '';

  evaluate(
    snapshot: ContextSnapshot,
    options?: { force?: boolean },
  ): ProactiveSuggestion[] {
    const suggestions = RecommendationEngine.generate(snapshot);

    const taskSuggestions = this.taskReminders();
    const combined = [...suggestions, ...taskSuggestions];

    if (combined.length === 0) {
      return [];
    }

    const now = Date.now();
    const top = combined.sort(
      (a, b) => priorityWeight(b.priority) - priorityWeight(a.priority),
    )[0];

    if (!options?.force) {
      if (now - this.lastEmittedAt < MIN_INTERVAL_MS) {
        return [];
      }
      if (top.contextReason === this.lastReason) {
        return [];
      }
    }

    this.lastEmittedAt = now;
    this.lastReason = top.contextReason;
    return [top];
  }

  private taskReminders(): ProactiveSuggestion[] {
    const tasks = useTaskStore.getState().getActiveTasks();
    const highPriority = tasks.filter(t => t.priority === 'high' && !t.completed);

    if (highPriority.length === 0) {
      return [];
    }

    const now = Date.now();
    return [
      {
        id: `task-reminder-${now}`,
        type: 'task_reminder',
        priority: 'medium',
        title: 'Priority tasks waiting',
        message: `${highPriority.length} high-priority task(s) — "${highPriority[0].title}" is up first.`,
        actionLabel: 'View tasks',
        actionId: 'open_tasks',
        createdAt: now,
        expiresAt: now + 30 * 60 * 1000,
        contextReason: 'pending_high_priority_tasks',
      },
    ];
  }
}

function priorityWeight(p: ProactiveSuggestion['priority']): number {
  switch (p) {
    case 'urgent':
      return 4;
    case 'high':
      return 3;
    case 'medium':
      return 2;
    default:
      return 1;
  }
}

export const proactiveEngine = new ProactiveEngine();
