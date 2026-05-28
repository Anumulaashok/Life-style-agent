import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';

import { QUICK_ACTIONS, type QuickActionId } from '../../ai/prompts/quickActions';
import { colors, radius, spacing, typography } from '../../theme';

interface QuickActionBarProps {
  onAction: (id: QuickActionId) => void;
  disabled?: boolean;
  loading?: boolean;
}

export function QuickActionBar({
  onAction,
  disabled,
  loading,
}: QuickActionBarProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}>
      {loading ? (
        <ActivityIndicator color={colors.neonCyan} style={styles.loader} />
      ) : null}
      {QUICK_ACTIONS.map(action => (
        <TouchableOpacity
          key={action.id}
          disabled={disabled}
          onPress={() => onAction(action.id)}
          activeOpacity={0.7}
          style={[styles.chip, disabled && styles.chipDisabled]}>
          <Text style={styles.emoji}>{action.emoji}</Text>
          <Text style={styles.label}>{action.label}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
  },
  chipDisabled: {
    opacity: 0.5,
  },
  emoji: {
    fontSize: 14,
  },
  label: {
    ...typography.caption,
    color: colors.neonCyan,
    textTransform: 'none',
    letterSpacing: 0,
    fontSize: 12,
  },
  loader: {
    marginRight: spacing.sm,
  },
});
