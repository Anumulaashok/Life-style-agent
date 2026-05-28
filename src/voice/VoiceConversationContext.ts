import AsyncStorage from '@react-native-async-storage/async-storage';

import { createId } from '../ai/utils/id';
import { emotionalIntelligence } from '../intelligence/emotional/EmotionalIntelligenceLayer';
export interface VoiceTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  interrupted?: boolean;
}

const KEY = '@lifepilot/voice-context';

export class VoiceConversationContext {
  private turns: VoiceTurn[] = [];
  private hydrated = false;

  async hydrate(): Promise<void> {
    if (this.hydrated) return;
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) this.turns = JSON.parse(raw) as VoiceTurn[];
    } catch {
      // ignore
    }
    this.hydrated = true;
  }

  append(role: 'user' | 'assistant', text: string, interrupted = false): void {
    this.turns.push({
      id: createId('vturn'),
      role,
      text,
      timestamp: Date.now(),
      interrupted,
    });
    this.turns = this.turns.slice(-40);
    void AsyncStorage.setItem(KEY, JSON.stringify(this.turns));
  }

  getRecent(limit = 8): VoiceTurn[] {
    return this.turns.slice(-limit);
  }

  buildContextPrompt(): string {
    const mode = emotionalIntelligence.getMode();
    const recent = this.getRecent(6)
      .map(t => `${t.role}: ${t.text}`)
      .join('\n');
    return `Personality: ${mode}. Recent voice conversation:\n${recent}`;
  }

  markInterrupted(): void {
    const last = this.turns[this.turns.length - 1];
    if (last) last.interrupted = true;
  }

  clear(): void {
    this.turns = [];
    void AsyncStorage.removeItem(KEY);
  }
}

export const voiceConversationContext = new VoiceConversationContext();
