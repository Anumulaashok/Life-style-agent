import { useCallback, useEffect, useState } from 'react';

import { voiceService } from '../services/voice/VoiceService';
import type { VoiceSessionState } from '../services/voice/VoiceArchitecture';
import { useAssistantStore } from '../store/assistantStore';
import { analytics } from '../platform/analytics/AnalyticsService';
import { voiceCommandRouter } from '../voice/VoiceCommandRouter';
import { voiceConversationContext } from '../voice/VoiceConversationContext';

export function useVoiceAssistant() {
  const [state, setState] = useState<VoiceSessionState>(voiceService.getState());
  const [partialText, setPartialText] = useState('');
  const sendMessage = useAssistantStore(s => s.sendMessage);
  const setStatus = useAssistantStore(s => s.setStatus);
  const expandPanel = useAssistantStore(s => s.expandPanel);

  useEffect(() => {
    const unsubState = voiceService.onStateChange(setState);
    const unsubTranscript = voiceService.onTranscript(t => {
      setPartialText(t.text);
      if (t.isFinal) {
        setPartialText('');
      }
    });
    return () => {
      unsubState();
      unsubTranscript();
    };
  }, []);

  const startListening = useCallback(async () => {
    analytics.track('voice_session', { action: 'start' });
    setStatus('listening');
    await voiceService.startSession({ wakeWordEnabled: true });
  }, [setStatus]);

  const stopListening = useCallback(async () => {
    setStatus('thinking');
    const text = await voiceService.finalizeListening(partialText);
    await voiceService.syncToConversationMemory();
    setStatus('idle');
    analytics.track('voice_session', { action: 'complete', length: text.length });
    expandPanel();
    voiceConversationContext.append('user', text);
    const routed = await voiceCommandRouter.route(text);
    if (routed.handled && routed.response) {
      voiceConversationContext.append('assistant', routed.response);
      await voiceService.speak(routed.response);
      if (!/prepare|plan/i.test(text)) {
        return;
      }
    }
    await sendMessage(text);
  }, [partialText, sendMessage, setStatus, expandPanel]);

  const toggleListening = useCallback(async () => {
    if (state === 'listening') {
      await stopListening();
    } else {
      await startListening();
    }
  }, [state, startListening, stopListening]);

  const speak = useCallback(async (text: string) => {
    await voiceService.speak(text);
  }, []);

  return {
    state,
    partialText,
    isListening: state === 'listening',
    isSpeaking: state === 'speaking',
    startListening,
    stopListening,
    toggleListening,
    speak,
  };
}
