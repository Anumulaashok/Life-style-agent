import AsyncStorage from '@react-native-async-storage/async-storage';

import { createId } from '../ai/utils/id';
import { aiService } from '../services/ai/AIService';
import { advancedMemoryGraph } from '../memory/AdvancedMemoryGraph';

export interface GoalMilestone {
  id: string;
  title: string;
  dueHint?: string;
  completed: boolean;
  order: number;
}

export interface LongTermGoal {
  id: string;
  title: string;
  description: string;
  category: 'career' | 'health' | 'learning' | 'startup' | 'personal';
  progress: number;
  milestones: GoalMilestone[];
  targetDate?: string;
  createdAt: number;
  updatedAt: number;
}

const GOALS_KEY = '@lifepilot/long-term-goals';

export class GoalPlanningEngine {
  private goals: LongTermGoal[] = [];

  async hydrate(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(GOALS_KEY);
      if (raw) this.goals = JSON.parse(raw) as LongTermGoal[];
    } catch {
      // ignore
    }
  }

  getGoals(): LongTermGoal[] {
    return [...this.goals];
  }

  async createGoal(
    title: string,
    description: string,
    category: LongTermGoal['category'],
  ): Promise<LongTermGoal> {
    const goal: LongTermGoal = {
      id: createId('goal'),
      title,
      description,
      category,
      progress: 0,
      milestones: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    advancedMemoryGraph.remember('goal', title, description);
    this.goals = [goal, ...this.goals];
    await this.persist();
    return goal;
  }

  async generateRoadmap(goalId: string): Promise<LongTermGoal | null> {
    const goal = this.goals.find(g => g.id === goalId);
    if (!goal) return null;

    const result = await aiService.generate(
      [
        {
          role: 'system',
          content: 'Generate 5-8 milestones for a long-term goal. One per line, no numbering.',
        },
        {
          role: 'user',
          content: `Goal: ${goal.title}\n${goal.description}\nCategory: ${goal.category}`,
        },
      ],
      { temperature: 0.4, maxOutputTokens: 500 },
    );

    goal.milestones = result.text
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)
      .slice(0, 8)
      .map((title, i) => ({
        id: createId('ms'),
        title: title.replace(/^[\d\-*•.]+\s*/, ''),
        completed: false,
        order: i,
      }));

    goal.updatedAt = Date.now();
    await this.persist();
    return goal;
  }

  completeMilestone(goalId: string, milestoneId: string): void {
    const goal = this.goals.find(g => g.id === goalId);
    if (!goal) return;
    const ms = goal.milestones.find(m => m.id === milestoneId);
    if (ms) ms.completed = true;
    const done = goal.milestones.filter(m => m.completed).length;
    goal.progress = goal.milestones.length ? done / goal.milestones.length : 0;
    goal.updatedAt = Date.now();
    void this.persist();
  }

  forecastCompletion(goalId: string): string {
    const goal = this.goals.find(g => g.id === goalId);
    if (!goal) return 'Goal not found';
    const remaining = goal.milestones.filter(m => !m.completed).length;
    if (remaining === 0) return 'Goal complete — time to celebrate!';
    return `~${remaining * 2} weeks at current pace (${Math.round(goal.progress * 100)}% done)`;
  }

  private async persist(): Promise<void> {
    await AsyncStorage.setItem(GOALS_KEY, JSON.stringify(this.goals));
  }
}

export const goalPlanningEngine = new GoalPlanningEngine();
