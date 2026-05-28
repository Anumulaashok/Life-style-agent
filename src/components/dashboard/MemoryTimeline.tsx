import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { MemoryTimelineEntry } from '../../memory/AdvancedMemoryGraph';
import { colors, spacing, typography } from '../../theme';

interface MemoryTimelineProps {
  entries: MemoryTimelineEntry[];
}

export function MemoryTimeline({ entries }: MemoryTimelineProps) {
  if (entries.length === 0) {
    return (
      <Text style={styles.empty}>Memory timeline fills as you work with LifePilot.</Text>
    );
  }

  return (
    <View>
      {entries.slice(0, 6).map(entry => (
        <View key={entry.id} style={styles.row}>
          <View style={styles.dot} />
          <View style={styles.content}>
            <Text style={styles.label}>{entry.label}</Text>
            <Text style={styles.snippet} numberOfLines={2}>
              {entry.snippet}
            </Text>
            <Text style={styles.time}>
              {new Date(entry.timestamp).toLocaleString()}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    ...typography.body,
    color: colors.textMuted,
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.neonCyan,
    marginTop: 6,
  },
  content: { flex: 1 },
  label: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontSize: 14,
  },
  snippet: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  time: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 4,
    textTransform: 'none',
    letterSpacing: 0,
  },
});
