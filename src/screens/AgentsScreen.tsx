import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AgentsStackParamList } from '../navigation/types';

import { ApprovalCard } from '../components/agents/ApprovalCard';
import { WorkflowTimeline } from '../components/agents/WorkflowTimeline';
import { CodingCopilotCard } from '../components/copilot/CodingCopilotCard';
import { ExecutionPreviewCard } from '../components/execution/ExecutionPreviewCard';
import { WorkflowRecorderPanel } from '../components/execution/WorkflowRecorderPanel';
import { GlassCard } from '../components/ui/GlassCard';
import { NeonButton } from '../components/ui/NeonButton';
import type { ApprovalMode } from '../approval/types';
import type { CodingCopilotInsight } from '../copilot/CodingCopilotEngine';
import { codingCopilot } from '../copilot/CodingCopilotEngine';
import { CODING_QUICK_ACTIONS } from '../copilot/codingContext';
import { workflowRecorder } from '../execution/WorkflowRecorder';
import { agentOrchestrator } from '../agents/orchestrator/AgentOrchestrator';
import { WORKFLOWS } from '../workflows/definitions';
import { useAgentStore } from '../store/agentStore';
import { useApprovalStore } from '../store/approvalStore';
import { useContextStore } from '../store/contextStore';
import { useExecutionStore } from '../store/executionStore';
import { useAssistantStore } from '../store/assistantStore';
import { colors, spacing, typography, radius } from '../theme';

const APPROVAL_MODES: { id: ApprovalMode; label: string }[] = [
  { id: 'manual', label: 'Manual' },
  { id: 'assisted', label: 'Assisted' },
  { id: 'trusted_apps', label: 'Trusted apps' },
  { id: 'read_only', label: 'Read-only' },
];

type Props = NativeStackScreenProps<AgentsStackParamList, 'AgentsMain'>;

export function AgentsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const specialists = useMemo(() => agentOrchestrator.listSpecialists(), []);
  const queue = useApprovalStore(useShallow(s => s.queue));
  const pending = useMemo(() => queue.filter(a => a.status === 'pending_approval'), [queue]);
  const approve = useApprovalStore(s => s.approve);
  const reject = useApprovalStore(s => s.reject);
  const workflowRuns = useAgentStore(useShallow(s => s.workflowRuns));
  const runWorkflow = useAgentStore(s => s.runWorkflow);

  const execApprovals = useExecutionStore(useShallow(s => s.pendingApprovals));
  const approvalMode = useExecutionStore(s => s.approvalMode);
  const setApprovalMode = useExecutionStore(s => s.setApprovalMode);
  const createPlan = useExecutionStore(s => s.createAndSubmitPlan);
  const approveExecution = useExecutionStore(s => s.approveExecution);
  const rejectExecution = useExecutionStore(s => s.rejectExecution);
  const auditEntries = useExecutionStore(useShallow(s => s.auditEntries));
  const recordedWorkflows = useExecutionStore(useShallow(s => s.recordedWorkflows));
  const startRecording = useExecutionStore(s => s.startRecording);
  const stopRecording = useExecutionStore(s => s.stopRecording);
  const isPlanning = useExecutionStore(s => s.isPlanning);
  const sendMessage = useAssistantStore(s => s.sendMessage);

  const snapshot = useContextStore(s => s.snapshot);
  const [prefs, setPrefs] = useState(() => agentOrchestrator.getApprovalPrefs());
  const [goalInput, setGoalInput] = useState('Prepare me for tomorrow’s interview');
  const [codingInsight, setCodingInsight] = useState<CodingCopilotInsight>({
    active: false,
    suggestions: CODING_QUICK_ACTIONS,
  });
  const [isRecording, setIsRecording] = useState(false);

  useEffect(() => {
    void codingCopilot
      .evaluate(snapshot?.foregroundApp?.packageName, snapshot?.foregroundApp?.appName)
      .then(setCodingInsight);
  }, [snapshot?.foregroundApp?.packageName]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.xl,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: spacing.lg,
      }}>
      <Text style={styles.badge}>STEP 8 · EXECUTION OS</Text>
      <Text style={styles.title}>Automation & Execution</Text>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>AI action planner</Text>
        <TextInput
          style={styles.input}
          value={goalInput}
          onChangeText={setGoalInput}
          placeholder="Describe a goal to plan..."
          placeholderTextColor={colors.textMuted}
          multiline
        />
        <NeonButton
          label={isPlanning ? 'Planning…' : 'Generate execution plan'}
          onPress={() => void createPlan(goalInput)}
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>
          Execution approvals ({execApprovals.length})
        </Text>
        {execApprovals.length === 0 ? (
          <Text style={styles.hint}>
            Plans appear here with step-by-step preview before running.
          </Text>
        ) : (
          execApprovals.map(item => (
            <ExecutionPreviewCard
              key={item.id}
              approval={item}
              onApprove={stepIds => void approveExecution(item.id, stepIds)}
              onReject={() => rejectExecution(item.id)}
            />
          ))
        )}
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Approval mode</Text>
        <View style={styles.modeRow}>
          {APPROVAL_MODES.map(m => (
            <Pressable
              key={m.id}
              style={[styles.modeChip, approvalMode === m.id && styles.modeChipActive]}
              onPress={() => setApprovalMode(m.id)}>
              <Text
                style={[
                  styles.modeChipText,
                  approvalMode === m.id && styles.modeChipTextActive,
                ]}>
                {m.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </GlassCard>

      <GlassCard style={styles.card}>
        <CodingCopilotCard
          insight={codingInsight}
          onAction={async actionId => {
            const text = await codingCopilot.runAction(actionId);
            await sendMessage(text);
          }}
        />
        {!codingInsight.active ? (
          <Text style={styles.hint}>
            Open a coding app or error screen for contextual copilot actions.
          </Text>
        ) : null}
      </GlassCard>

      <GlassCard style={styles.card}>
        <WorkflowRecorderPanel
          isRecording={isRecording}
          workflows={recordedWorkflows}
          onStart={name => {
            startRecording(name);
            setIsRecording(true);
          }}
          onStop={() => {
            void stopRecording();
            setIsRecording(workflowRecorder.isRecording());
          }}
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Tool approvals ({pending.length})</Text>
        {pending.length === 0 ? (
          <Text style={styles.hint}>No pending tool actions.</Text>
        ) : (
          pending.map(action => (
            <ApprovalCard
              key={action.id}
              action={action}
              onApprove={payload => void approve(action.id, payload)}
              onReject={() => void reject(action.id)}
            />
          ))
        )}
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Low-risk auto-approve</Text>
          <Switch
            value={prefs.lowRisk}
            onValueChange={v => {
              agentOrchestrator.setApprovalPrefs({ lowRisk: v });
              setPrefs(agentOrchestrator.getApprovalPrefs());
            }}
          />
        </View>
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Audit log</Text>
        {auditEntries.slice(0, 5).map(entry => (
          <Text key={entry.id} style={styles.auditLine}>
            {entry.success ? '✓' : '✗'} {entry.label} — {entry.detail}
          </Text>
        ))}
        {auditEntries.length === 0 ? (
          <Text style={styles.hint}>Execution history will appear here.</Text>
        ) : null}
        <Text
          style={styles.auditLink}
          onPress={() => navigation.navigate('ActionAudit')}>
          View action audit log →
        </Text>
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Active agents</Text>
        {specialists.map(agent => (
          <View key={agent.id} style={styles.agentRow}>
            <Text style={styles.agentName}>{agent.name}</Text>
            <Text style={styles.agentDesc}>{agent.description}</Text>
          </View>
        ))}
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Automations</Text>
        {WORKFLOWS.map(wf => (
          <Pressable
            key={wf.id}
            style={styles.workflowBtn}
            onPress={() => void runWorkflow(wf.id)}>
            <Text style={styles.workflowEmoji}>{wf.emoji}</Text>
            <View style={styles.workflowText}>
              <Text style={styles.workflowName}>{wf.name}</Text>
              <Text style={styles.workflowDesc}>{wf.description}</Text>
            </View>
          </Pressable>
        ))}
      </GlassCard>

      <GlassCard>
        <Text style={styles.sectionTitle}>Workflow timeline</Text>
        <WorkflowTimeline runs={workflowRuns} />
      </GlassCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  badge: { ...typography.label, color: colors.neonPink, marginBottom: spacing.sm },
  title: {
    ...typography.hero,
    color: colors.textPrimary,
    fontSize: 24,
    marginBottom: spacing.lg,
  },
  card: { marginBottom: spacing.lg },
  sectionTitle: {
    ...typography.subtitle,
    color: colors.neonCyan,
    marginBottom: spacing.md,
  },
  hint: { ...typography.body, color: colors.textMuted, fontSize: 13 },
  input: {
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.textPrimary,
    minHeight: 72,
    marginBottom: spacing.md,
    textAlignVertical: 'top',
  },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  modeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  modeChipActive: {
    borderColor: colors.neonCyan,
    backgroundColor: colors.neonCyan + '18',
  },
  modeChipText: { color: colors.textMuted, fontSize: 12 },
  modeChipTextActive: { color: colors.neonCyan, fontWeight: '700' },
  auditLine: {
    color: colors.textSecondary,
    fontSize: 12,
    marginBottom: spacing.xs,
  },
  auditLink: {
    ...typography.caption,
    color: colors.neonCyan,
    marginTop: spacing.md,
    textTransform: 'none',
    letterSpacing: 0,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  toggleLabel: { ...typography.body, color: colors.textPrimary, fontSize: 14 },
  agentRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  agentName: { ...typography.subtitle, color: colors.textPrimary, fontSize: 15 },
  agentDesc: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
    marginTop: 2,
  },
  workflowBtn: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  workflowEmoji: { fontSize: 22 },
  workflowText: { flex: 1 },
  workflowName: { ...typography.subtitle, color: colors.textPrimary, fontSize: 14 },
  workflowDesc: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
  },
});
