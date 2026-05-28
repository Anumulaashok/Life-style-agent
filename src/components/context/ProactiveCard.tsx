import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import type { ProactiveSuggestion } from '../../context/types';
import { colors, radius, spacing, typography } from '../../theme';

interface ProactiveCardProps {
  suggestion: ProactiveSuggestion;
  onAction: () => void;
  onDismiss: () => void;
}

export function ProactiveCard({
  suggestion,
  onAction,
  onDismiss,
}: ProactiveCardProps) {
  const scale = useSharedValue(0.92);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 14, stiffness: 180 });
  }, [scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const priorityColor =
    suggestion.priority === 'high' || suggestion.priority === 'urgent'
      ? colors.neonPink
      : colors.neonCyan;

  return (
    <Animated.View
      entering={FadeInDown.duration(280)}
      exiting={FadeOutDown.duration(200)}
      style={[styles.card, animStyle, { borderColor: priorityColor }]}>
      <View style={styles.header}>
        <View style={[styles.dot, { backgroundColor: priorityColor }]} />
        <Text style={styles.title}>{suggestion.title}</Text>
        <Pressable onPress={onDismiss} hitSlop={12}>
          <Text style={styles.dismiss}>✕</Text>
        </Pressable>
      </View>
      <Text style={styles.message}>{suggestion.message}</Text>
      {suggestion.actionLabel ? (
        <Pressable style={styles.actionBtn} onPress={onAction}>
          <Text style={styles.actionText}>{suggestion.actionLabel}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: 100,
    backgroundColor: colors.backgroundElevated,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    shadowColor: colors.neonCyan,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 20,
    zIndex: 10001,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  title: {
    ...typography.subtitle,
    color: colors.textPrimary,
    flex: 1,
    fontSize: 15,
  },
  dismiss: {
    color: colors.textMuted,
    fontSize: 16,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  actionBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.neonCyan,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
  },
  actionText: {
    ...typography.caption,
    color: colors.background,
    fontWeight: '700',
    textTransform: 'none',
    letterSpacing: 0,
  },
});
