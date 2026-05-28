import { Platform } from 'react-native';

import { env } from '../../config/env';
import { conversationMemory } from '../../ai/memory/ConversationMemoryManager';
import { createId } from '../../ai/utils/id';
import type {
  IVoicePipeline,
  VoiceSessionConfig,
  VoiceSessionState,
  VoiceTranscript,
} from './VoiceArchitecture';

const DEFAULT_WAKE_PHRASES = ['hey lifepilot', 'ok lifepilot', 'hey life pilot'];

export interface VoiceConversationEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  source: 'voice' | 'text';
}

class VoiceService implements IVoicePipeline {
  private state: VoiceSessionState = 'idle';
  private config: VoiceSessionConfig = {
    wakeWordEnabled: env.voiceWakeWordEnabled,
    continuousListening: env.voiceContinuousListening,
    language: env.voiceLanguage,
  };
  private transcriptCallbacks: Set<(t: VoiceTranscript) => void> = new Set();
  private stateCallbacks: Set<(s: VoiceSessionState) => void> = new Set();
  private voiceHistory: VoiceConversationEntry[] = [];
  private partialTranscript = '';
  private listenTimer: ReturnType<typeof setTimeout> | null = null;
  private ttsQueue: string[] = [];
  private isSpeaking = false;

  getState(): VoiceSessionState {
    return this.state;
  }

  getConfig(): VoiceSessionConfig {
    return { ...this.config };
  }

  getVoiceHistory(): VoiceConversationEntry[] {
    return [...this.voiceHistory];
  }

  async startSession(config?: Partial<VoiceSessionConfig>): Promise<void> {
    this.config = { ...this.config, ...config };
    this.setState('listening');
    this.partialTranscript = '';

    if (Platform.OS === 'android' || Platform.OS === 'ios') {
      // Native STT module can be wired here (@react-native-voice/voice)
      // For now, simulate listening window for UX integration
      this.listenTimer = setTimeout(() => {
        this.setState('processing');
      }, 300);
    }
  }

  async stopSession(): Promise<void> {
    if (this.listenTimer) {
      clearTimeout(this.listenTimer);
      this.listenTimer = null;
    }
    if (this.state === 'listening') {
      this.setState('idle');
    }
  }

  /** Push audio transcript from native STT or simulated input */
  submitTranscript(text: string, isFinal = true): void {
    const trimmed = text.trim();
    if (!trimmed) return;

    this.partialTranscript = isFinal ? '' : trimmed;

    const transcript: VoiceTranscript = {
      text: trimmed,
      isFinal,
      confidence: isFinal ? 0.92 : 0.7,
    };

    this.transcriptCallbacks.forEach(cb => cb(transcript));

    if (isFinal) {
      this.recordEntry('user', trimmed);
      if (this.config.wakeWordEnabled && this.isWakePhrase(trimmed)) {
        this.handleWakePhrase(trimmed);
        return;
      }
      this.setState('processing');
    }
  }

  /** Complete voice turn — returns text for assistant pipeline */
  async finalizeListening(fallbackPrompt?: string): Promise<string> {
    const text =
      this.partialTranscript ||
      fallbackPrompt ||
      'What should I focus on right now?';
    this.submitTranscript(text, true);
    this.setState('idle');
    return text.replace(new RegExp(DEFAULT_WAKE_PHRASES.join('|'), 'gi'), '').trim() || text;
  }

  async speak(text: string): Promise<void> {
    this.ttsQueue.push(text);
    if (this.isSpeaking) return;

    this.isSpeaking = true;
    this.setState('speaking');

    // Native TTS (react-native-tts) hooks here
    const words = text.split(' ').length;
    const durationMs = Math.min(Math.max(words * 80, 800), 8000);

    await new Promise<void>(resolve => {
      setTimeout(() => {
        this.recordEntry('assistant', text);
        this.ttsQueue.shift();
        this.isSpeaking = false;
        this.setState(this.ttsQueue.length > 0 ? 'speaking' : 'idle');
        if (this.ttsQueue.length > 0) {
          void this.speak(this.ttsQueue[0]!);
        }
        resolve();
      }, durationMs);
    });
  }

  async syncToConversationMemory(): Promise<void> {
    const messages = conversationMemory.getMessages();
    const lastVoice = this.voiceHistory.slice(-10);
    for (const entry of lastVoice) {
      const exists = messages.some(
        m => m.content === entry.text && m.role === entry.role,
      );
      if (!exists && entry.role === 'user') {
        await conversationMemory.append({
          id: entry.id,
          role: 'user',
          content: entry.text,
          timestamp: entry.timestamp,
        });
      }
    }
  }

  onTranscript(callback: (t: VoiceTranscript) => void): () => void {
    this.transcriptCallbacks.add(callback);
    return () => this.transcriptCallbacks.delete(callback);
  }

  onStateChange(callback: (s: VoiceSessionState) => void): () => void {
    this.stateCallbacks.add(callback);
    return () => this.stateCallbacks.delete(callback);
  }

  private setState(state: VoiceSessionState): void {
    this.state = state;
    this.stateCallbacks.forEach(cb => cb(state));
  }

  private isWakePhrase(text: string): boolean {
    const lower = text.toLowerCase();
    return DEFAULT_WAKE_PHRASES.some(p => lower.includes(p));
  }

  private handleWakePhrase(text: string): void {
    const afterWake = text
      .replace(new RegExp(DEFAULT_WAKE_PHRASES.join('|'), 'gi'), '')
      .trim();
    if (afterWake) {
      this.submitTranscript(afterWake, true);
    } else {
      void this.speak('I am listening. What do you need?');
    }
  }

  private recordEntry(role: 'user' | 'assistant', text: string): void {
    this.voiceHistory.push({
      id: createId('voice'),
      role,
      text,
      timestamp: Date.now(),
      source: 'voice',
    });
    this.voiceHistory = this.voiceHistory.slice(-100);
  }
}

export const voiceService = new VoiceService();

/** @deprecated use voiceService */
export const voicePipeline: IVoicePipeline = voiceService;
