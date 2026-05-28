import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors, spacing, typography } from '../../theme';

interface MissionControlCardProps {
  productivityScore: number;
  burnoutRisk: number;
  nextAction: string | null;
  agentCount: number;
}

export function MissionControlCard({
  productivityScore,
  burnoutRisk,
  nextAction,
  agentCount,
}: MissionControlCardProps) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.04, { duration: 1200 }),
        withTiming(1, { duration: 1200 }),
      ),
      -1,
      true,
    );
  }, [pulse]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const scoreColor =
    productivityScore >= 70
      ? colors.neonGreen
      : productivityScore >= 45
        ? colors.neonCyan
        : colors.warning;

  return (
    <Animated.View style={[styles.card, animStyle]}>
      <Text style={styles.badge}>AI MISSION CONTROL</Text>
      <Text style={[styles.score, { color: scoreColor }]}>{productivityScore}</Text>
      <Text style={styles.label}>Live productivity score</Text>
      <View style={styles.row}>
        <Text style={styles.meta}>Burnout risk {(burnoutRisk * 100).toFixed(0)}%</Text>
        <Text style={styles.meta}>{agentCount} agents active</Text>
      </View>
      {nextAction ? (
        <Text style={styles.next}>Next likely: {nextAction.replace(/_/g, ' ')}</Text>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.neonCyan + '55',
    backgroundColor: colors.surface + 'CC',
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  badge: {
    ...typography.caption,
    color: colors.neonPurple,
    marginBottom: spacing.sm,
  },
  score: {
    fontSize: 48,
    fontWeight: '800',
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'none',
    letterSpacing: 0,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
  },
  next: {
    ...typography.body,
    color: colors.neonCyan,
    fontSize: 13,
    marginTop: spacing.md,
  },
});
