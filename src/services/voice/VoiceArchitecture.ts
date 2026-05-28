/**
 * Voice assistant architecture (Step 2 — structure only).
 * Implement in Step 3+ with react-native-voice / native STT.
 */

export type VoiceSessionState =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'error';

export interface VoiceSessionConfig {
  wakeWordEnabled: boolean;
  continuousListening: boolean;
  language: string;
}

export interface VoiceTranscript {
  text: string;
  isFinal: boolean;
  confidence?: number;
}

export interface IVoicePipeline {
  startSession(config?: Partial<VoiceSessionConfig>): Promise<void>;
  stopSession(): Promise<void>;
  onTranscript(callback: (t: VoiceTranscript) => void): () => void;
  onStateChange(callback: (state: VoiceSessionState) => void): () => void;
}

export { voiceService, voiceService as voicePipeline } from './VoiceService';
