import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../../theme';

interface FocusHeatmapProps {
  scores: number[];
  labels?: string[];
}

const HOURS = ['6a', '9a', '12p', '3p', '6p', '9p'];

export function FocusHeatmap({ scores, labels = HOURS }: FocusHeatmapProps) {
  const cells = scores.length > 0 ? scores : [40, 55, 70, 65, 50, 35];

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {cells.map((score, i) => {
          const intensity = Math.min(1, score / 100);
          const bg = `rgba(0, 255, 200, ${0.15 + intensity * 0.65})`;
          return (
            <View key={labels[i] ?? i} style={styles.cellWrap}>
              <View style={[styles.cell, { backgroundColor: bg }]}>
                <Text style={styles.cellScore}>{score}</Text>
              </View>
              <Text style={styles.cellLabel}>{labels[i] ?? ''}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  cellWrap: {
    flex: 1,
    alignItems: 'center',
  },
  cell: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  cellScore: {
    ...typography.caption,
    color: colors.textPrimary,
    fontSize: 11,
    textTransform: 'none',
    letterSpacing: 0,
  },
  cellLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 4,
    fontSize: 9,
    textTransform: 'none',
    letterSpacing: 0,
  },
});
