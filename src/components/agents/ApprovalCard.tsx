import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { AgentAction } from '../../agents/types';
import { colors, radius, spacing, typography } from '../../theme';

interface ApprovalCardProps {
  action: AgentAction;
  onApprove: (editedPayload?: Record<string, unknown>) => void;
  onReject: () => void;
}

export function ApprovalCard({ action, onApprove, onReject }: ApprovalCardProps) {
  const [draft, setDraft] = useState(
    JSON.stringify(action.editedPayload ?? action.payload, null, 2),
  );

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.agent}>{action.agentId}</Text>
        <Text style={styles.risk}>{action.risk} risk</Text>
      </View>
      <Text style={styles.title}>{action.title}</Text>
      <Text style={styles.description}>{action.description}</Text>
      <TextInput
        style={styles.payload}
        multiline
        value={draft}
        onChangeText={setDraft}
      />
      <View style={styles.actions}>
        <Pressable style={styles.rejectBtn} onPress={onReject}>
          <Text style={styles.rejectText}>Reject</Text>
        </Pressable>
        <Pressable
          style={styles.approveBtn}
          onPress={() => {
            try {
              onApprove(JSON.parse(draft));
            } catch {
              onApprove(action.payload);
            }
          }}>
          <Text style={styles.approveText}>Approve</Text>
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
    borderColor: colors.surfaceBorder,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  agent: {
    ...typography.caption,
    color: colors.neonPurple,
    textTransform: 'uppercase',
  },
  risk: {
    ...typography.caption,
    color: colors.warning,
    textTransform: 'none',
    letterSpacing: 0,
  },
  title: {
    ...typography.subtitle,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: spacing.md,
  },
  payload: {
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: spacing.md,
    fontSize: 12,
    fontFamily: 'monospace',
    minHeight: 80,
    marginBottom: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  rejectBtn: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
    alignItems: 'center',
  },
  rejectText: {
    color: colors.danger,
    fontWeight: '600',
  },
  approveBtn: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.neonCyan,
    alignItems: 'center',
  },
  approveText: {
    color: colors.background,
    fontWeight: '700',
  },
});
