import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '../../theme';

interface BubbleMiniWidgetProps {
  focusScore: number;
  tasksRemaining: number;
  onPressFocus?: () => void;
  onPressPlan?: () => void;
}

export function BubbleMiniWidget({
  focusScore,
  tasksRemaining,
  onPressFocus,
  onPressPlan,
}: BubbleMiniWidgetProps) {
  const focusColor =
    focusScore >= 70
      ? colors.neonGreen
      : focusScore >= 45
        ? colors.neonCyan
        : colors.warning;

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: focusColor }]} />
        <Text style={styles.score}>{focusScore}</Text>
        <Text style={styles.label}>focus</Text>
      </View>
      <Text style={styles.tasks}>{tasksRemaining} tasks</Text>
      <View style={styles.actions}>
        <Pressable style={styles.chip} onPress={onPressFocus}>
          <Text style={styles.chipText}>Focus</Text>
        </Pressable>
        <Pressable style={styles.chip} onPress={onPressPlan}>
          <Text style={styles.chipText}>Plan</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.xs,
    backgroundColor: colors.backgroundElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: spacing.sm,
    minWidth: 100,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  score: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontSize: 14,
  },
  label: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
    fontSize: 10,
  },
  tasks: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
    textTransform: 'none',
    letterSpacing: 0,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  chip: {
    backgroundColor: 'rgba(0,255,255,0.12)',
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  chipText: {
    ...typography.caption,
    color: colors.neonCyan,
    fontSize: 10,
    textTransform: 'none',
    letterSpacing: 0,
  },
});
