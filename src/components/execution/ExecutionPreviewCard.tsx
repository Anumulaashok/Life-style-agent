import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import type { PendingExecutionApproval } from '../../approval/types';
import { colors, radius, spacing, typography } from '../../theme';

interface ExecutionPreviewCardProps {
  approval: PendingExecutionApproval;
  onApprove: (stepIds: string[]) => void;
  onReject: () => void;
}

export function ExecutionPreviewCard({
  approval,
  onApprove,
  onReject,
}: ExecutionPreviewCardProps) {
  const [selected, setSelected] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(approval.preview.steps.map(s => [s.id, s.selected])),
  );

  const toggle = (id: string) =>
    setSelected(prev => ({ ...prev, [id]: !prev[id] }));

  return (
    <View style={styles.card}>
      <Text style={styles.badge}>EXECUTION PREVIEW</Text>
      <Text style={styles.goal}>{approval.preview.goal}</Text>
      <Text style={styles.summary}>{approval.preview.summary}</Text>

      {approval.preview.warnings.length > 0 ? (
        <View style={styles.warnBox}>
          {approval.preview.warnings.map((w, i) => (
            <Text key={i} style={styles.warnText}>
              ⚠ {w}
            </Text>
          ))}
        </View>
      ) : null}

      <Text style={styles.section}>
        Steps ({approval.preview.riskyCount} need attention)
      </Text>
      {approval.preview.steps.map(step => (
        <View key={step.id} style={styles.stepRow}>
          <Switch
            value={!!selected[step.id]}
            onValueChange={() => toggle(step.id)}
          />
          <View style={styles.stepBody}>
            <Text style={styles.stepTitle}>{step.title}</Text>
            <Text style={styles.stepRisk}>{step.risk} risk · {step.kind}</Text>
          </View>
        </View>
      ))}

      <View style={styles.actions}>
        <Pressable style={styles.rejectBtn} onPress={onReject}>
          <Text style={styles.rejectText}>Reject</Text>
        </Pressable>
        <Pressable
          style={styles.approveBtn}
          onPress={() =>
            onApprove(
              Object.entries(selected)
                .filter(([, v]) => v)
                .map(([id]) => id),
            )
          }>
          <Text style={styles.approveText}>Run selected</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.neonPurple + '44',
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  badge: {
    ...typography.caption,
    color: colors.neonPurple,
    marginBottom: spacing.xs,
  },
  goal: {
    ...typography.subtitle,
    color: colors.textPrimary,
  },
  summary: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  warnBox: {
    backgroundColor: colors.warning + '18',
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  warnText: {
    ...typography.caption,
    color: colors.warning,
    textTransform: 'none',
    letterSpacing: 0,
  },
  section: {
    ...typography.label,
    color: colors.neonCyan,
    marginBottom: spacing.sm,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  stepBody: { flex: 1 },
  stepTitle: {
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 13,
  },
  stepRisk: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  rejectBtn: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    alignItems: 'center',
  },
  rejectText: { color: colors.textMuted },
  approveBtn: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.neonCyan + '33',
    borderWidth: 1,
    borderColor: colors.neonCyan,
    alignItems: 'center',
  },
  approveText: { color: colors.neonCyan, fontWeight: '700' },
});
