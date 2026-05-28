import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Portal } from '@gorhom/portal';

import { ProactiveCard } from '../context/ProactiveCard';
import { useProactiveSuggestions } from '../../hooks/useProactiveSuggestions';
import { useOverlayStore } from '../../store/overlayStore';
import { AssistantPanel } from './AssistantPanel';
import { FloatingAssistantBubble } from './FloatingAssistantBubble';

const PORTAL_HOST = 'lifepilot-assistant';

export const ASSISTANT_PORTAL_HOST = PORTAL_HOST;

export function AssistantOverlay() {
  const { activeCard, dismissCard, handleAction } = useProactiveSuggestions();
  const nativeOverlayActive = useOverlayStore(s => s.nativeOverlayActive);
  const alwaysOn = useOverlayStore(s => s.alwaysOn);
  const hideInAppBubble = nativeOverlayActive && alwaysOn;

  return (
    <Portal hostName={PORTAL_HOST}>
      <View style={styles.overlay} pointerEvents="box-none">
        {activeCard ? (
          <ProactiveCard
            suggestion={activeCard}
            onAction={() => void handleAction(activeCard.actionId)}
            onDismiss={dismissCard}
          />
        ) : null}
        <AssistantPanel />
        {!hideInAppBubble ? <FloatingAssistantBubble /> : null}
      </View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 1000,
    elevation: 1000,
  },
});
