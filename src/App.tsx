import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PortalHost, PortalProvider } from '@gorhom/portal';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  ASSISTANT_PORTAL_HOST,
  AssistantOverlay,
} from './components/assistant/AssistantOverlay';
import { useActionMemory } from './hooks/useActionMemory';
import { useAIInitialization } from './hooks/useAIInitialization';
import { useContextEngine } from './hooks/useContextEngine';
import { useAdaptiveOS } from './hooks/useAdaptiveOS';
import { useLifeOS } from './hooks/useLifeOS';
import { useOverlayController } from './hooks/useOverlayController';
import { useExecutionAssistant } from './hooks/useExecutionAssistant';
import { usePlatform } from './hooks/usePlatform';
import { RootNavigator } from './navigation/RootNavigator';
import { PermissionsOnboardingScreen } from './screens/PermissionsOnboardingScreen';
import { useAssistantStore } from './store/assistantStore';
import { useOverlayStore } from './store/overlayStore';
import { colors } from './theme';

function AppRoot() {
  const { ready } = useAIInitialization();
  useContextEngine();
  useLifeOS();
  useAdaptiveOS();
  useOverlayController();
  useExecutionAssistant();
  usePlatform();
  useActionMemory();
  const onboardingComplete = useOverlayStore(s => s.onboardingComplete);
  const refreshPersonalityBanner = useAssistantStore(
    state => state.refreshPersonalityBanner,
  );

  useEffect(() => {
    if (ready) {
      refreshPersonalityBanner();
    }
  }, [ready, refreshPersonalityBanner]);

  if (!onboardingComplete) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        <PermissionsOnboardingScreen />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <RootNavigator />
      <PortalHost name={ASSISTANT_PORTAL_HOST} />
      <AssistantOverlay />
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <PortalProvider>
          <AppRoot />
        </PortalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
