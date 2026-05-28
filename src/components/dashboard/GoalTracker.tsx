import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../../theme';

export interface GoalItem {
  id: string;
  title: string;
  progress: number;
  target: string;
}

interface GoalTrackerProps {
  goals: GoalItem[];
}

export function GoalTracker({ goals }: GoalTrackerProps) {
  if (goals.length === 0) {
    return (
      <Text style={styles.empty}>
        Add goals via chat: "Store goal: ship LifePilot v1"
      </Text>
    );
  }

  return (
    <View style={styles.list}>
      {goals.map(goal => (
        <View key={goal.id} style={styles.item}>
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={1}>
              {goal.title}
            </Text>
            <Text style={styles.percent}>{Math.round(goal.progress * 100)}%</Text>
          </View>
          <View style={styles.track}>
            <View
              style={[styles.fill, { width: `${Math.min(100, goal.progress * 100)}%` }]}
            />
          </View>
          <Text style={styles.target}>{goal.target}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
  },
  item: {
    gap: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 14,
    flex: 1,
  },
  percent: {
    ...typography.caption,
    color: colors.neonCyan,
    textTransform: 'none',
    letterSpacing: 0,
  },
  track: {
    height: 6,
    backgroundColor: colors.surfaceBorder,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.neonCyan,
    borderRadius: 3,
  },
  target: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
    fontSize: 11,
  },
  empty: {
    ...typography.body,
    color: colors.textMuted,
    fontSize: 13,
  },
});
