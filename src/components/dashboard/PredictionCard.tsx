import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ProductivityPrediction } from '../../prediction/types';
import { colors, spacing, typography } from '../../theme';

interface PredictionCardProps {
  predictions: ProductivityPrediction[];
}

export function PredictionCard({ predictions }: PredictionCardProps) {
  if (predictions.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Predictive insights</Text>
      {predictions.slice(0, 4).map(p => (
        <View key={p.id} style={styles.row}>
          <Text style={styles.icon}>
            {p.severity === 'critical' ? '🔴' : p.severity === 'warning' ? '🟡' : '🔵'}
          </Text>
          <View style={styles.body}>
            <Text style={styles.predTitle}>{p.title}</Text>
            <Text style={styles.predMsg}>{p.message}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.sm },
  title: {
    ...typography.subtitle,
    color: colors.neonPink,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  icon: { fontSize: 14, marginTop: 2 },
  body: { flex: 1 },
  predTitle: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontSize: 14,
  },
  predMsg: {
    ...typography.body,
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
});
