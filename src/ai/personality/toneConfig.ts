export type ToneLevel = 'chill' | 'balanced' | 'intense';

export interface ToneConfig {
  level: ToneLevel;
  sarcasm: number;
  humor: number;
  accountability: number;
  emojiFrequency: number;
}

export const DEFAULT_TONE: ToneConfig = {
  level: 'balanced',
  sarcasm: 0.6,
  humor: 0.75,
  accountability: 0.8,
  emojiFrequency: 0.4,
};

export const TONE_PRESETS: Record<ToneLevel, ToneConfig> = {
  chill: {
    level: 'chill',
    sarcasm: 0.3,
    humor: 0.5,
    accountability: 0.5,
    emojiFrequency: 0.2,
  },
  balanced: DEFAULT_TONE,
  intense: {
    level: 'intense',
    sarcasm: 0.8,
    humor: 0.6,
    accountability: 1,
    emojiFrequency: 0.5,
  },
};

export function toneToPromptFragment(tone: ToneConfig): string {
  return `Tone calibration: sarcasm=${tone.sarcasm}, humor=${tone.humor}, accountability=${tone.accountability}. Match this energy.`;
}
