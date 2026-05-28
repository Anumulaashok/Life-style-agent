import AsyncStorage from '@react-native-async-storage/async-storage';

import { personalityEngine } from '../ai/personality/PersonalityEngine';
import { TONE_PRESETS } from '../ai/personality/toneConfig';
import { emotionalIntelligence } from '../intelligence/emotional/EmotionalIntelligenceLayer';
import type { PersonalityMode } from '../intelligence/emotional/types';

export type RelationshipMode =
  | 'founder'
  | 'hacker'
  | 'strict_accountability'
  | 'calm_productivity';

const MODE_MAP: Record<RelationshipMode, PersonalityMode> = {
  founder: 'executive_assistant',
  hacker: 'chill_hacker',
  strict_accountability: 'strict_accountability',
  calm_productivity: 'motivational',
};

const HUMOR_LEVEL: Record<RelationshipMode, number> = {
  founder: 0.3,
  hacker: 0.8,
  strict_accountability: 0.2,
  calm_productivity: 0.5,
};

const PROFILE_KEY = '@lifepilot/relationship-profile';

export interface RelationshipProfile {
  mode: RelationshipMode;
  humorLevel: number;
  motivationStyle: 'data' | 'empathy' | 'challenge' | 'calm';
  trustScore: number;
  interactionCount: number;
}

export class RelationshipEngine {
  private profile: RelationshipProfile = {
    mode: 'founder',
    humorLevel: 0.5,
    motivationStyle: 'empathy',
    trustScore: 0.5,
    interactionCount: 0,
  };

  async hydrate(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(PROFILE_KEY);
      if (raw) this.profile = JSON.parse(raw) as RelationshipProfile;
    } catch {
      // ignore
    }
  }

  getProfile(): RelationshipProfile {
    return { ...this.profile };
  }

  async setMode(mode: RelationshipMode): Promise<void> {
    this.profile.mode = mode;
    this.profile.humorLevel = HUMOR_LEVEL[mode];
    this.profile.motivationStyle =
      mode === 'founder'
        ? 'data'
        : mode === 'hacker'
          ? 'challenge'
          : mode === 'strict_accountability'
            ? 'challenge'
            : 'calm';
    await emotionalIntelligence.setMode(MODE_MAP[mode]);
    personalityEngine.setTone(
      mode === 'hacker'
        ? TONE_PRESETS.chill
        : mode === 'strict_accountability'
          ? TONE_PRESETS.intense
          : TONE_PRESETS.balanced,
    );
    await this.persist();
  }

  recordInteraction(positive: boolean): void {
    this.profile.interactionCount += 1;
    this.profile.trustScore = Math.min(
      1,
      Math.max(0, this.profile.trustScore + (positive ? 0.02 : -0.01)),
    );
    void this.persist();
  }

  buildPromptFragment(): string {
    return `Relationship mode: ${this.profile.mode}. Humor: ${this.profile.humorLevel}. Motivation: ${this.profile.motivationStyle}. Trust: ${(this.profile.trustScore * 100).toFixed(0)}%.`;
  }

  private async persist(): Promise<void> {
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(this.profile));
  }
}

export const relationshipEngine = new RelationshipEngine();
