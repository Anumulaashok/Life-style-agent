import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { AutomationSuggestion } from '../../intelligence/suggestions/AutomationSuggestionEngine';
import { colors, spacing, typography } from '../../theme';

interface AutomationSuggestionsProps {
  suggestions: AutomationSuggestion[];
  onRun?: (suggestion: AutomationSuggestion) => void;
}

export function AutomationSuggestions({
  suggestions,
  onRun,
}: AutomationSuggestionsProps) {
  if (suggestions.length === 0) {
    return (
      <Text style={styles.empty}>No automation suggestions right now.</Text>
    );
  }

  return (
    <View style={styles.list}>
      {suggestions.map(s => (
        <Pressable
          key={s.id}
          style={styles.card}
          onPress={() => onRun?.(s)}>
          <View style={styles.header}>
            <Text style={styles.title}>{s.title}</Text>
            <Text style={styles.confidence}>
              {Math.round(s.confidence * 100)}%
            </Text>
          </View>
          <Text style={styles.desc}>{s.description}</Text>
          <Text style={styles.reason}>{s.reason}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  card: {
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.backgroundElevated,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontSize: 14,
    flex: 1,
  },
  confidence: {
    ...typography.caption,
    color: colors.neonGreen,
    textTransform: 'none',
    letterSpacing: 0,
  },
  desc: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: spacing.xs,
  },
  reason: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
    textTransform: 'none',
    letterSpacing: 0,
  },
  empty: {
    ...typography.body,
    color: colors.textMuted,
    fontSize: 13,
  },
});
