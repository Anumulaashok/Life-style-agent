import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Markdown from 'react-native-markdown-display';

import type { ChatMessage } from '../../ai/types';
import { colors, radius, spacing, typography } from '../../theme';
import { LoadingShimmer } from './LoadingShimmer';

interface ChatMessageBubbleProps {
  message: ChatMessage;
}

const markdownStyles = StyleSheet.create({
  body: {
    color: colors.textPrimary,
    fontSize: 14,
    lineHeight: 21,
  },
  heading1: { color: colors.neonCyan, marginVertical: spacing.xs },
  heading2: { color: colors.neonCyan, marginVertical: spacing.xs },
  strong: { color: colors.textPrimary, fontWeight: '700' },
  bullet_list: { marginVertical: spacing.xs },
  ordered_list: { marginVertical: spacing.xs },
  code_inline: {
    backgroundColor: colors.background,
    color: colors.neonGreen,
    borderRadius: 4,
    paddingHorizontal: 4,
    fontFamily: 'monospace',
  },
  fence: {
    backgroundColor: colors.background,
    borderColor: colors.surfaceBorder,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginVertical: spacing.xs,
  },
  code_block: {
    color: colors.neonGreen,
    fontFamily: 'monospace',
    fontSize: 12,
  },
});

function ChatMessageBubbleComponent({ message }: ChatMessageBubbleProps) {
  const isUser = message.role === 'user';

  if (message.isStreaming && !message.content) {
    return <LoadingShimmer />;
  }

  return (
    <View
      style={[
        styles.bubble,
        isUser ? styles.userBubble : styles.aiBubble,
        message.error && styles.errorBubble,
      ]}>
      {isUser ? (
        <Text style={[styles.text, styles.userText]}>{message.content}</Text>
      ) : (
        <Markdown style={markdownStyles}>{message.content || ' '}</Markdown>
      )}
      {message.isStreaming && message.content ? (
        <Text style={styles.cursor}>▍</Text>
      ) : null}
    </View>
  );
}

export const ChatMessageBubble = memo(ChatMessageBubbleComponent);

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '90%',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    marginBottom: spacing.sm,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: colors.neonCyan,
  },
  errorBubble: {
    borderColor: colors.danger,
  },
  text: {
    ...typography.body,
    fontSize: 14,
  },
  userText: {
    color: colors.background,
  },
  cursor: {
    color: colors.neonCyan,
    fontSize: 12,
    marginTop: 2,
  },
});
