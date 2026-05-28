import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { WorkflowRun } from '../../agents/types';
import { colors, spacing, typography } from '../../theme';

interface WorkflowTimelineProps {
  runs: WorkflowRun[];
}

export function WorkflowTimeline({ runs }: WorkflowTimelineProps) {
  if (runs.length === 0) {
    return (
      <Text style={styles.empty}>No workflow runs yet. Start an automation below.</Text>
    );
  }

  return (
    <View>
      {runs.map(run => (
        <View key={run.id} style={styles.run}>
          <Text style={styles.runTitle}>{run.workflowId}</Text>
          <Text style={styles.runMeta}>
            {run.status} · {new Date(run.startedAt).toLocaleTimeString()}
          </Text>
          {run.steps.map(step => (
            <View key={step.id} style={styles.step}>
              <Text style={styles.stepIcon}>
                {step.status === 'completed' ? '✓' : '○'}
              </Text>
              <Text style={styles.stepLabel}>{step.label}</Text>
            </View>
          ))}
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
  run: {
    marginBottom: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  runTitle: {
    ...typography.subtitle,
    color: colors.neonCyan,
  },
  runMeta: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.sm,
    textTransform: 'none',
    letterSpacing: 0,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  stepIcon: {
    color: colors.neonGreen,
    width: 16,
  },
  stepLabel: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 13,
  },
});
