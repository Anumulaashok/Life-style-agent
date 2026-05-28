import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { closePanelProgress, openPanelProgress } from '../../animations/panelTransitions';
import { useAIChat } from '../../hooks/useAIChat';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant';
import { aiService } from '../../services/ai/AIService';
import { useAssistantStore } from '../../store/assistantStore';
import { isGeminiConfigured } from '../../config/env';
import { colors, radius, spacing, typography } from '../../theme';
import type { ChatMessage } from '../../ai/types';
import { NeonButton } from '../ui/NeonButton';
import { AssistantAvatar } from './AssistantAvatar';
import { ChatMessageBubble } from './ChatMessageBubble';
import { QuickActionBar } from './QuickActionBar';
import { TypingIndicator } from './TypingIndicator';

export function AssistantPanel() {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const panelState = useAssistantStore(state => state.panelState);
  const minimizePanel = useAssistantStore(state => state.minimizePanel);
  const setStatus = useAssistantStore(state => state.setStatus);
  const status = useAssistantStore(state => state.status);

  const {
    messages,
    inputDraft,
    personalityBanner,
    isThinking,
    error,
    setInputDraft,
    send,
    runQuickAction,
  } = useAIChat();

  const { toggleListening, isListening, partialText } = useVoiceAssistant();

  const progress = useSharedValue(0);
  const [quotaLabel, setQuotaLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!isGeminiConfigured()) {
      setQuotaLabel(null);
      return;
    }
    const s = aiService.getQuotaStatus();
    setQuotaLabel(
      `${s.dailyRemaining}/${s.limits.requestsPerDay} Gemini requests left today`,
    );
  }, [status, messages.length]);

  useEffect(() => {
    progress.value =
      panelState === 'expanded' ? openPanelProgress() : closePanelProgress();
  }, [panelState, progress]);

  useEffect(() => {
    if (messages.length > 0) {
      listRef.current?.scrollToEnd({ animated: true });
    }
  }, [messages.length, messages[messages.length - 1]?.content]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: (1 - progress.value) * 40 },
      { scale: 0.94 + progress.value * 0.06 },
    ],
  }));

  if (panelState !== 'expanded') {
    return null;
  }

  const handleMicPress = () => {
    void toggleListening();
  };

  const handleTaskPress = () => {
    void send(
      'I need help organizing my tasks. Parse what I share and create a prioritized list.',
    );
  };

  const showTyping =
    isThinking && !messages.some(m => m.isStreaming && m.content);

  return (
    <>
      <Pressable style={styles.backdrop} onPress={minimizePanel} />
      <Animated.View
        style={[
          styles.panel,
          { paddingBottom: insets.bottom + spacing.lg },
          animatedStyle,
        ]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.inner}>
          <View style={styles.header}>
            <AssistantAvatar status={status} />
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>LifePilot AI</Text>
              <Text style={styles.headerSubtitle} numberOfLines={2}>
                {personalityBanner}
              </Text>
              {!isGeminiConfigured() ? (
                <Text style={styles.apiWarning}>
                  Add GEMINI_API_KEY to .env for live AI
                </Text>
              ) : null}
            </View>
            <Pressable onPress={minimizePanel} style={styles.closeBtn}>
              <Text style={styles.closeText}>−</Text>
            </Pressable>
          </View>

          <View style={styles.statusRow}>
            <View
              style={[styles.statusDot, isThinking && styles.statusActive]}
            />
            <Text style={styles.statusLabel}>
              {isListening
                ? `Listening${partialText ? `: ${partialText}` : '...'}`
                : status === 'streaming'
                  ? `Streaming (${aiService.lastRoute ?? 'cloud'})...`
                  : status === 'thinking'
                    ? 'Thinking...'
                    : isGeminiConfigured()
                      ? quotaLabel
                        ? `Gemini — ${quotaLabel}`
                        : 'Gemini 2.5 Flash — online'
                      : 'Local AI mode — offline fallback'}
            </Text>
          </View>

          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={item => item.id}
            style={styles.chatList}
            contentContainerStyle={styles.chatContent}
            renderItem={({ item }) => <ChatMessageBubble message={item} />}
            ListFooterComponent={showTyping ? <TypingIndicator /> : null}
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <QuickActionBar
            onAction={id => void runQuickAction(id)}
            disabled={isThinking}
            loading={isThinking}
          />

          <View style={styles.inputRow}>
            <Pressable style={styles.iconBtn} onPress={handleMicPress}>
              <Text style={styles.iconBtnText}>🎙</Text>
            </Pressable>
            <TextInput
              value={inputDraft}
              onChangeText={setInputDraft}
              placeholder="Ask LifePilot anything..."
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              editable={!isThinking}
              onSubmitEditing={() => void send()}
              returnKeyType="send"
            />
            <Pressable style={styles.iconBtn} onPress={handleTaskPress}>
              <Text style={styles.iconBtnText}>✚</Text>
            </Pressable>
          </View>

          <NeonButton
            label={isThinking ? 'Thinking...' : 'Send'}
            onPress={() => void send()}
            style={styles.sendBtn}
          />
        </KeyboardAvoidingView>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlay,
  },
  panel: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.xl,
    maxHeight: '78%',
    backgroundColor: colors.backgroundElevated,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    overflow: 'hidden',
    shadowColor: colors.neonPurple,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 16,
  },
  inner: {
    padding: spacing.lg,
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    ...typography.title,
    color: colors.neonCyan,
  },
  headerSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textTransform: 'none',
    letterSpacing: 0,
  },
  apiWarning: {
    ...typography.caption,
    color: colors.warning,
    marginTop: spacing.xs,
    textTransform: 'none',
    letterSpacing: 0,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  closeText: {
    color: colors.textPrimary,
    fontSize: 22,
    lineHeight: 24,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.textMuted,
  },
  statusActive: {
    backgroundColor: colors.neonGreen,
  },
  statusLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'none',
    letterSpacing: 0,
  },
  chatList: {
    maxHeight: 280,
    marginBottom: spacing.md,
  },
  chatContent: {
    paddingBottom: spacing.sm,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    marginBottom: spacing.sm,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 14,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: {
    fontSize: 18,
  },
  sendBtn: {
    marginTop: spacing.xs,
  },
});
