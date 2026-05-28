import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CODING_QUICK_ACTIONS } from '../../copilot/codingContext';
import type { CodingCopilotInsight } from '../../copilot/CodingCopilotEngine';
import { colors, radius, spacing, typography } from '../../theme';

interface CodingCopilotCardProps {
  insight: CodingCopilotInsight;
  onAction: (actionId: (typeof CODING_QUICK_ACTIONS)[number]['id']) => void;
}

export function CodingCopilotCard({ insight, onAction }: CodingCopilotCardProps) {
  if (!insight.active) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.badge}>CODING COPILOT</Text>
      {insight.analysis ? (
        <Text style={styles.analysis} numberOfLines={4}>
          {insight.analysis}
        </Text>
      ) : null}
      <View style={styles.chips}>
        {insight.suggestions.map(action => (
          <Pressable
            key={action.id}
            style={styles.chip}
            onPress={() => onAction(action.id)}>
            <Text style={styles.chipText}>{action.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.neonCyan + '44',
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  badge: {
    ...typography.caption,
    color: colors.neonCyan,
    marginBottom: spacing.sm,
  },
  analysis: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.neonCyan + '55',
    backgroundColor: colors.neonCyan + '12',
  },
  chipText: {
    color: colors.neonCyan,
    fontSize: 12,
    fontWeight: '600',
  },
});
