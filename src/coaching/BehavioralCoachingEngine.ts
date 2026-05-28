import { createId } from '../ai/utils/id';
import { emotionalIntelligence } from '../intelligence/emotional/EmotionalIntelligenceLayer';
import type { PersonalityMode } from '../intelligence/emotional/types';
import { adaptiveLearningEngine } from '../learning/AdaptiveLearningEngine';

export type CoachingMode =
  | 'strict_discipline'
  | 'motivational'
  | 'calm_assistant'
  | 'executive_operator';

const MODE_MAP: Record<CoachingMode, PersonalityMode> = {
  strict_discipline: 'strict_accountability',
  motivational: 'motivational',
  calm_assistant: 'chill_hacker',
  executive_operator: 'executive_assistant',
};

export interface CoachingNudge {
  id: string;
  type: 'procrastination' | 'celebration' | 'focus' | 'habit' | 'accountability';
  title: string;
  message: string;
  tone: CoachingMode;
}

export class BehavioralCoachingEngine {
  private mode: CoachingMode = 'motivational';

  async hydrate(): Promise<void> {
    await emotionalIntelligence.hydrate();
    const emo = emotionalIntelligence.getMode();
    this.mode =
      emo === 'strict_accountability'
        ? 'strict_discipline'
        : emo === 'chill_hacker'
          ? 'calm_assistant'
          : emo === 'executive_assistant'
            ? 'executive_operator'
            : 'motivational';
  }

  getMode(): CoachingMode {
    return this.mode;
  }

  async setMode(mode: CoachingMode): Promise<void> {
    this.mode = mode;
    await emotionalIntelligence.setMode(MODE_MAP[mode]);
  }

  generateNudges(context: {
    focusScore: number;
    tasksCompletedToday: number;
    scrollEvents: number;
    streakDays?: number;
  }): CoachingNudge[] {
    const nudges: CoachingNudge[] = [];
    const tone = this.mode;

    if (context.scrollEvents > 20 && context.focusScore < 50) {
      nudges.push({
        id: createId('coach'),
        type: 'procrastination',
        title: 'Procrastination loop detected',
        message: this.toneMessage(
          tone,
          'Stop the scroll spiral. 25-minute sprint — now.',
          'Gentle nudge: your brain wants a win. Pick one task and finish it.',
          'You are looping. Close distractions. Execute one deliverable.',
        ),
        tone,
      });
    }

    if (context.tasksCompletedToday >= 3) {
      nudges.push({
        id: createId('coach'),
        type: 'celebration',
        title: 'Momentum unlocked',
        message: this.toneMessage(
          tone,
          `${context.tasksCompletedToday} tasks down. Keep the streak alive.`,
          `Amazing — ${context.tasksCompletedToday} tasks! You are building real momentum.`,
          'Solid execution. Stack one more high-impact task before EOD.',
        ),
        tone,
      });
    }

    const hours = adaptiveLearningEngine.getProductiveHours();
    if (hours.length > 0 && context.focusScore < 60) {
      nudges.push({
        id: createId('coach'),
        type: 'focus',
        title: 'Focus routine',
        message: `Your peak window is near ${hours[0]}:00. Protect it for deep work.`,
        tone,
      });
    }

    return nudges;
  }

  private toneMessage(
    mode: CoachingMode,
    strict: string,
    calm: string,
    executive: string,
  ): string {
    switch (mode) {
      case 'strict_discipline':
        return strict;
      case 'calm_assistant':
        return calm;
      case 'executive_operator':
        return executive;
      default:
        return calm;
    }
  }
}

export const behavioralCoachingEngine = new BehavioralCoachingEngine();
