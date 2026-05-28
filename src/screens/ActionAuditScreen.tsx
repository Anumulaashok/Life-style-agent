import React, { useCallback } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { GlassCard } from '../components/ui/GlassCard';
import type { AgentsStackParamList } from '../navigation/types';
import type { ActionStatus, AgentAction } from '../agents/types';
import { useApprovalStore } from '../store/approvalStore';
import { colors, radius, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<AgentsStackParamList, 'ActionAudit'>;

const STATUS_CONFIG: Record<
  ActionStatus,
  { label: string; color: string }
> = {
  pending_approval: { label: 'Pending', color: colors.warning },
  approved: { label: 'Approved', color: colors.neonCyan },
  executed: { label: 'Executed', color: colors.success },
  failed: { label: 'Failed', color: colors.danger },
  rejected: { label: 'Rejected', color: colors.neonPink },
  undone: { label: 'Undone', color: colors.textMuted },
};

const RISK_COLOR: Record<string, string> = {
  low: colors.success,
  medium: colors.warning,
  high: colors.danger,
};

function formatTime(ms?: number): string {
  if (!ms) return '—';
  const d = new Date(ms);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function StatusBadge({ status }: { status: ActionStatus }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: colors.textMuted };
  return (
    <View style={[styles.badge, { borderColor: cfg.color + '66' }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

function AuditRow({
  action,
  onUndo,
}: {
  action: AgentAction;
  onUndo: (id: string) => void;
}) {
  const canUndo =
    action.status === 'executed' ||
    action.status === 'failed' ||
    action.status === 'rejected';

  return (
    <View style={styles.row}>
      <View style={styles.rowHeader}>
        <StatusBadge status={action.status} />
        <View style={[styles.riskDot, { backgroundColor: RISK_COLOR[action.risk] }]} />
        <Text style={styles.agentLabel}>{action.agentId}</Text>
        <Text style={styles.timeLabel}>{formatTime(action.resolvedAt ?? action.createdAt)}</Text>
      </View>
      <Text style={styles.actionTitle}>{action.title}</Text>
      <Text style={styles.actionDesc} numberOfLines={2}>{action.description}</Text>
      {action.result ? (
        <Text style={styles.resultText} numberOfLines={2}>
          {action.result}
        </Text>
      ) : null}
      {canUndo ? (
        <Pressable
          style={styles.undoBtn}
          onPress={() => onUndo(action.id)}
          hitSlop={8}>
          <Text style={styles.undoBtnText}>
            {action.status === 'rejected' ? 'Retry' : 'Undo'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ActionAuditScreen({ navigation: _nav }: Props) {
  const insets = useSafeAreaInsets();
  const history = useApprovalStore(useShallow(s => s.history));
  const undoAction = useApprovalStore(s => s.undoAction);

  const handleUndo = useCallback(
    (id: string) => {
      void undoAction(id);
    },
    [undoAction],
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.xl,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: spacing.lg,
      }}>
      <Text style={styles.title}>Action audit log</Text>
      <Text style={styles.subtitle}>
        {history.length} action{history.length !== 1 ? 's' : ''} resolved
      </Text>

      {history.length === 0 ? (
        <GlassCard style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            Approved, rejected, and auto-executed actions will appear here.
          </Text>
        </GlassCard>
      ) : (
        <GlassCard>
          {history.map((action, index) => (
            <React.Fragment key={action.id}>
              <AuditRow action={action} onUndo={handleUndo} />
              {index < history.length - 1 ? <View style={styles.divider} /> : null}
            </React.Fragment>
          ))}
        </GlassCard>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  title: {
    ...typography.hero,
    color: colors.textPrimary,
    fontSize: 22,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    marginBottom: spacing.xl,
    fontSize: 13,
  },
  emptyCard: { marginTop: spacing.md },
  emptyText: { ...typography.body, color: colors.textMuted, fontSize: 14 },
  row: { paddingVertical: spacing.md },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  badge: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  riskDot: { width: 6, height: 6, borderRadius: 3 },
  agentLabel: {
    ...typography.caption,
    color: colors.neonPurple,
    textTransform: 'none',
    letterSpacing: 0,
    flex: 1,
  },
  timeLabel: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
  },
  actionTitle: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontSize: 14,
    marginBottom: 2,
  },
  actionDesc: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 12,
  },
  resultText: {
    ...typography.body,
    color: colors.neonGreen,
    fontSize: 12,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  undoBtn: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.neonCyan + '55',
  },
  undoBtnText: {
    color: colors.neonCyan,
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: colors.surfaceBorder,
  },
});
