import { emotionalIntelligence } from '../../intelligence/emotional/EmotionalIntelligenceLayer';
import { LIFEPILOT_IDENTITY } from '../prompts/systemPrompts';
import { DEFAULT_TONE, toneToPromptFragment, type ToneConfig } from './toneConfig';
import { getRandomHumorLine, maybeInjectHumor } from './humorInjections';

export interface PersonalityContext {
  userName?: string;
  preferredTone?: ToneConfig;
  recentWins?: string[];
  struggles?: string[];
}

class PersonalityEngine {
  private tone: ToneConfig = DEFAULT_TONE;

  setTone(tone: ToneConfig): void {
    this.tone = tone;
  }

  getTone(): ToneConfig {
    return this.tone;
  }

  buildSystemPrompt(context: PersonalityContext = {}): string {
    const parts = [
      LIFEPILOT_IDENTITY,
      emotionalIntelligence.buildModePromptFragment(),
      toneToPromptFragment(context.preferredTone ?? this.tone),
    ];

    if (context.userName) {
      parts.push(`Address the user as ${context.userName} occasionally.`);
    }
    if (context.recentWins?.length) {
      parts.push(`Recent wins to reference: ${context.recentWins.join(', ')}`);
    }
    if (context.struggles?.length) {
      parts.push(
        `Gentle accountability areas: ${context.struggles.join(', ')}`,
      );
    }

    return parts.join('\n\n');
  }

  getBannerMessage(): string {
    return getRandomHumorLine();
  }

  enhanceResponse(text: string): string {
    return maybeInjectHumor(text, 0.12);
  }

  getMotivationalPrompt(): string {
    return 'Give a 2-3 sentence motivational boost. Punchy, funny, caring.';
  }
}

export const personalityEngine = new PersonalityEngine();
