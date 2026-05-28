import AsyncStorage from '@react-native-async-storage/async-storage';

import { createId } from '../ai/utils/id';
import type { AITask } from '../store/taskStore';
import type {
  DailyPlan,
  EnergyLevel,
  PlanBlock,
  ReprioritizationResult,
  WorkloadForecast,
} from './types';

const PLAN_STORAGE_KEY = '@lifepilot/daily_plan_v1';

const FOCUS_HOURS = [9, 10, 11, 14, 15, 16];
const LOW_ENERGY_HOURS = [13, 17, 18];

function padHour(h: number): string {
  return `${h.toString().padStart(2, '0')}:00`;
}

function inferEnergy(hour: number): EnergyLevel {
  if (FOCUS_HOURS.includes(hour)) return 'peak';
  if (LOW_ENERGY_HOURS.includes(hour)) return 'low';
  return 'normal';
}

function blockTypeForTask(category: AITask['category']): PlanBlock['type'] {
  if (category === 'work' || category === 'learning') return 'deep_work';
  if (category === 'health') return 'personal';
  return 'shallow_work';
}

export class AutonomousPlanningEngine {
  private currentPlan: DailyPlan | null = null;

  async hydrate(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(PLAN_STORAGE_KEY);
      if (raw) {
        const plan = JSON.parse(raw) as DailyPlan;
        if (plan.date === new Date().toISOString().slice(0, 10)) {
          this.currentPlan = plan;
        }
      }
    } catch {
      // ignore
    }
  }

  getCurrentPlan(): DailyPlan | null {
    return this.currentPlan;
  }

  generateDailyPlan(tasks: AITask[], context?: { focusScore?: number }): DailyPlan {
    const today = new Date().toISOString().slice(0, 10);
    const active = tasks.filter(t => !t.completed);
    const sorted = [...active].sort((a, b) => {
      const p = { high: 0, medium: 1, low: 2 };
      return p[a.priority] - p[b.priority] || a.suggestedOrder - b.suggestedOrder;
    });

    const blocks: PlanBlock[] = [];
    let hour = 9;
    let blockIndex = 0;

    for (const task of sorted.slice(0, 8)) {
      const duration = Math.min(Math.max(task.estimatedMinutes, 25), 90);
      const endHour = hour + Math.ceil(duration / 60);
      const energy = inferEnergy(hour);

      blocks.push({
        id: createId('block'),
        title: task.title,
        type: blockTypeForTask(task.category),
        startTime: padHour(hour),
        endTime: padHour(Math.min(endHour, 20)),
        taskId: task.id,
        priority: task.priority,
        energyRequired: energy,
        completed: false,
      });

      hour = endHour;
      blockIndex += 1;

      if (blockIndex % 2 === 0 && hour < 19) {
        blocks.push({
          id: createId('break'),
          title: 'Recovery break',
          type: 'break',
          startTime: padHour(hour),
          endTime: padHour(hour + 1),
          priority: 'low',
          energyRequired: 'recovery',
          completed: false,
        });
        hour += 1;
      }
    }

    const totalMinutes = blocks
      .filter(b => b.type !== 'break')
      .reduce((sum, b) => {
        const start = parseInt(b.startTime.split(':')[0] ?? '9', 10);
        const end = parseInt(b.endTime.split(':')[0] ?? '10', 10);
        return sum + (end - start) * 60;
      }, 0);

    const workloadScore = Math.min(100, Math.round((totalMinutes / 480) * 100));
    const balanceScore = Math.max(
      0,
      100 - workloadScore + (context?.focusScore ?? 50) / 2,
    );

    const plan: DailyPlan = {
      id: createId('plan'),
      date: today,
      blocks,
      focusWindows: FOCUS_HOURS.slice(0, 3).map(h => ({
        start: padHour(h),
        end: padHour(h + 2),
      })),
      workloadScore,
      balanceScore: Math.min(100, Math.round(balanceScore)),
      summary: this.buildPlanSummary(blocks, workloadScore),
      updatedAt: Date.now(),
    };

    this.currentPlan = plan;
    void AsyncStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
    return plan;
  }

  reprioritize(tasks: AITask[], missedTaskIds: string[]): ReprioritizationResult {
    const moved: ReprioritizationResult['moved'] = [];
    const rescheduled: ReprioritizationResult['rescheduled'] = [];

    const active = tasks.filter(t => !t.completed);
    const missed = active.filter(t => missedTaskIds.includes(t.id));
    const onTrack = active.filter(t => !missedTaskIds.includes(t.id));

    const reordered = [
      ...missed.map((t, i) => ({ ...t, suggestedOrder: i })),
      ...onTrack.map((t, i) => ({ ...t, suggestedOrder: missed.length + i })),
    ];

    reordered.forEach((t, index) => {
      const original = active.find(o => o.id === t.id);
      if (original && original.suggestedOrder !== index) {
        moved.push({
          taskId: t.id,
          fromOrder: original.suggestedOrder,
          toOrder: index,
        });
      }
      if (missedTaskIds.includes(t.id)) {
        rescheduled.push({
          taskId: t.id,
          newDeadlineHint: 'Today PM — auto-rescheduled',
        });
      }
    });

    if (this.currentPlan) {
      this.currentPlan = {
        ...this.currentPlan,
        summary: `Reprioritized ${missed.length} missed tasks. ${this.currentPlan.summary}`,
        updatedAt: Date.now(),
      };
      void AsyncStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(this.currentPlan));
    }

    return {
      moved,
      rescheduled,
      reason:
        missed.length > 0
          ? `${missed.length} overdue tasks bumped to top of queue`
          : 'Plan is on track — no reprioritization needed',
    };
  }

  predictWorkload(tasks: AITask[], daysAhead = 3): WorkloadForecast[] {
    const forecasts: WorkloadForecast[] = [];
    const active = tasks.filter(t => !t.completed);
    const baseMinutes = active.reduce((s, t) => s + t.estimatedMinutes, 0);

    for (let d = 0; d < daysAhead; d++) {
      const date = new Date();
      date.setDate(date.getDate() + d);
      const dateStr = date.toISOString().slice(0, 10);
      const factor = d === 0 ? 1 : 0.7 / (d + 1);
      const estimatedMinutes = Math.round(baseMinutes * factor);
      const taskCount = Math.max(1, Math.round(active.length * factor));

      let riskLevel: WorkloadForecast['riskLevel'] = 'low';
      if (estimatedMinutes > 360) riskLevel = 'high';
      else if (estimatedMinutes > 240) riskLevel = 'medium';

      forecasts.push({
        date: dateStr,
        estimatedMinutes,
        taskCount,
        riskLevel,
        recommendation:
          riskLevel === 'high'
            ? 'Delegate or defer low-priority items'
            : riskLevel === 'medium'
              ? 'Protect morning focus blocks'
              : 'Good capacity — schedule deep work',
      });
    }

    return forecasts;
  }

  rescheduleMissedBlocks(missedBlockIds: string[]): DailyPlan | null {
    if (!this.currentPlan) return null;

    const blocks = this.currentPlan.blocks.map(block => {
      if (!missedBlockIds.includes(block.id) || block.completed) {
        return block;
      }
      const hour = parseInt(block.startTime.split(':')[0] ?? '9', 10);
      const newHour = Math.min(hour + 2, 19);
      return {
        ...block,
        startTime: padHour(newHour),
        endTime: padHour(newHour + 1),
      };
    });

    this.currentPlan = {
      ...this.currentPlan,
      blocks,
      summary: `Rescheduled ${missedBlockIds.length} missed blocks`,
      updatedAt: Date.now(),
    };
    void AsyncStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(this.currentPlan));
    return this.currentPlan;
  }

  optimizeFocusPeriods(focusScore: number): { start: string; end: string }[] {
    if (focusScore < 40) {
      return [{ start: '10:00', end: '11:30' }];
    }
    if (focusScore < 70) {
      return [
        { start: '09:00', end: '11:00' },
        { start: '14:00', end: '15:30' },
      ];
    }
    return this.currentPlan?.focusWindows ?? [
      { start: '09:00', end: '12:00' },
      { start: '14:00', end: '17:00' },
    ];
  }

  private buildPlanSummary(blocks: PlanBlock[], workload: number): string {
    const workBlocks = blocks.filter(b => b.type !== 'break').length;
    if (workload > 85) {
      return `Heavy day: ${workBlocks} focus blocks. Take breaks seriously.`;
    }
    if (workload < 40) {
      return `Light day: room for proactive work and learning.`;
    }
    return `Balanced plan with ${workBlocks} work blocks and recovery breaks.`;
  }
}

export const planningEngine = new AutonomousPlanningEngine();
