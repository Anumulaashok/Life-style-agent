import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ToneConfig } from '../../ai/personality/toneConfig';
import { createId } from '../../ai/utils/id';
import type { BurnoutIndicator } from '../behavior/types';
import type {
  Achievement,
  EmotionalState,
  PersonalityMode,
  RoutineNudge,
  StressLevel,
} from './types';

const ACHIEVEMENTS_KEY = '@lifepilot/achievements_v1';
const MODE_KEY = '@lifepilot/personality_mode_v1';

export const PERSONALITY_MODE_PROMPTS: Record<PersonalityMode, string> = {
  motivational:
    'You are an energetic coach. Celebrate wins, use vivid language, push forward with warmth.',
  strict_accountability:
    'You are a no-nonsense accountability partner. Direct, firm deadlines, zero fluff. Call out excuses kindly but firmly.',
  chill_hacker:
    'You are a relaxed hacker friend. Casual tone, tech metaphors, low pressure, still productive.',
  executive_assistant:
    'You are a polished executive assistant. Concise, professional, bullet points, calendar-aware.',
};

export const MODE_TONE_MAP: Record<PersonalityMode, ToneConfig> = {
  motivational: {
    level: 'intense',
    sarcasm: 0.2,
    humor: 0.7,
    accountability: 0.9,
    emojiFrequency: 0.6,
  },
  strict_accountability: {
    level: 'intense',
    sarcasm: 0.5,
    humor: 0.3,
    accountability: 1,
    emojiFrequency: 0.1,
  },
  chill_hacker: {
    level: 'chill',
    sarcasm: 0.6,
    humor: 0.85,
    accountability: 0.5,
    emojiFrequency: 0.5,
  },
  executive_assistant: {
    level: 'balanced',
    sarcasm: 0.1,
    humor: 0.2,
    accountability: 0.85,
    emojiFrequency: 0.05,
  },
};

export class EmotionalIntelligenceLayer {
  private mode: PersonalityMode = 'motivational';
  private achievements: Achievement[] = [];

  async hydrate(): Promise<void> {
    try {
      const [modeRaw, achievementsRaw] = await Promise.all([
        AsyncStorage.getItem(MODE_KEY),
        AsyncStorage.getItem(ACHIEVEMENTS_KEY),
      ]);
      if (modeRaw) {
        this.mode = modeRaw as PersonalityMode;
      }
      if (achievementsRaw) this.achievements = JSON.parse(achievementsRaw);
    } catch {
      // ignore
    }
  }

  getMode(): PersonalityMode {
    return this.mode;
  }

  getAchievements(): Achievement[] {
    return [...this.achievements];
  }

  async setMode(mode: PersonalityMode): Promise<void> {
    this.mode = mode;
    await AsyncStorage.setItem(MODE_KEY, mode);
  }

  detectStress(context: {
    focusScore: number;
    distractionMinutes: number;
    burnout: BurnoutIndicator;
    lateNightUsage?: boolean;
  }): EmotionalState {
    const signals: string[] = [];
    let stressLevel: StressLevel = 'low';

    if (context.focusScore < 40) signals.push('Low focus score');
    if (context.distractionMinutes > 150) signals.push('Extended distraction time');
    if (context.burnout.level === 'elevated' || context.burnout.level === 'critical') {
      signals.push(...context.burnout.signals.slice(0, 2));
    }
    if (context.lateNightUsage) signals.push('Late-night usage detected');

    if (signals.length >= 3) stressLevel = 'critical';
    else if (signals.length === 2) stressLevel = 'high';
    else if (signals.length === 1) stressLevel = 'moderate';

    const suggestedMode: PersonalityMode =
      stressLevel === 'critical' || stressLevel === 'high'
        ? 'chill_hacker'
        : stressLevel === 'moderate'
          ? 'motivational'
          : this.mode;

    return {
      stressLevel,
      signals,
      suggestedMode,
      encouragement:
        stressLevel !== 'low'
          ? 'You have done enough for now. One small win beats burning out.'
          : undefined,
    };
  }

  adaptToneForStress(state: EmotionalState): void {
    if (state.stressLevel === 'high' || state.stressLevel === 'critical') {
      void this.setMode('chill_hacker');
    }
  }

  celebrateAchievement(title: string, description: string): Achievement {
    const achievement: Achievement = {
      id: createId('ach'),
      title,
      description,
      unlockedAt: Date.now(),
    };
    this.achievements = [achievement, ...this.achievements].slice(0, 30);
    void AsyncStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(this.achievements));
    return achievement;
  }

  checkTaskMilestones(tasksCompleted: number): Achievement | null {
    const milestones = [1, 5, 10, 25, 50];
    if (!milestones.includes(tasksCompleted)) return null;

    const existing = this.achievements.find(a =>
      a.title.includes(`${tasksCompleted} tasks`),
    );
    if (existing) return null;

    return this.celebrateAchievement(
      `${tasksCompleted} tasks crushed`,
      `You completed ${tasksCompleted} tasks. That is real momentum.`,
    );
  }

  getRoutineNudges(stressLevel: StressLevel): RoutineNudge[] {
    const nudges: RoutineNudge[] = [
      {
        id: 'hydration',
        type: 'hydration',
        message: 'Hydration check — your brain runs on water, not vibes.',
        priority: 'low',
      },
      {
        id: 'movement',
        type: 'movement',
        message: 'Stand up, stretch, 2-minute walk. Future you says thanks.',
        priority: stressLevel === 'high' ? 'high' : 'medium',
      },
    ];

    if (stressLevel === 'high' || stressLevel === 'critical') {
      nudges.push({
        id: 'break',
        type: 'break',
        message: 'Stress is elevated — take a 10-minute recovery block now.',
        priority: 'high',
      });
    }

    return nudges;
  }

  buildModePromptFragment(): string {
    return PERSONALITY_MODE_PROMPTS[this.mode];
  }

  getGreetingForMode(userName?: string): string {
    const name = userName ? `, ${userName}` : '';
    switch (this.mode) {
      case 'strict_accountability':
        return `Ready to execute${name}? No excuses — what's priority one?`;
      case 'chill_hacker':
        return `Yo${name} — systems online. What are we shipping today?`;
      case 'executive_assistant':
        return `Good day${name}. Your agenda is ready when you are.`;
      default:
        return `Let's go${name}! Your future self is cheering already.`;
    }
  }
}

export const emotionalIntelligence = new EmotionalIntelligenceLayer();
