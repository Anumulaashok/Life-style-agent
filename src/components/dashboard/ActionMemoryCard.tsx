import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { SuggestedAction } from '../../memory/actionMemory/types';
import { colors, radius, spacing, typography } from '../../theme';

interface ActionMemoryCardProps {
  headline: string;
  bullets: string[];
  suggestions: SuggestedAction[];
  onRunSuggestion: (action: SuggestedAction) => void;
  onViewStored?: () => void;
}

export function ActionMemoryCard({
  headline,
  bullets,
  suggestions,
  onRunSuggestion,
  onViewStored,
}: ActionMemoryCardProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>🧠 Activity memory</Text>
        {onViewStored ? (
          <Pressable onPress={onViewStored} hitSlop={8}>
            <Text style={styles.viewAll}>View stored →</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.headline}>{headline}</Text>
      {bullets.map((b, i) => (
        <Text key={i} style={styles.bullet}>
          • {b}
        </Text>
      ))}
      {suggestions.length > 0 ? (
        <>
          <Text style={styles.sub}>Suggested actions</Text>
          {suggestions.slice(0, 3).map(s => (
            <Pressable
              key={s.id}
              style={styles.chip}
              onPress={() => onRunSuggestion(s)}>
              <Text style={styles.chipTitle}>{s.title}</Text>
              <Text style={styles.chipReason}>{s.reason}</Text>
            </Pressable>
          ))}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  viewAll: {
    color: colors.neonCyan,
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    ...typography.subtitle,
    color: colors.neonPurple,
  },
  headline: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  bullet: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: 2,
  },
  sub: {
    color: colors.neonCyan,
    fontSize: 12,
    fontWeight: '700',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.neonCyan + '10',
  },
  chipTitle: {
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  chipReason: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
});
