import React, { useCallback } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { PrivacyStackParamList, RootTabParamList } from '../navigation/types';

import { ActionMemoryCard } from '../components/dashboard/ActionMemoryCard';
import { AutomationSuggestions } from '../components/dashboard/AutomationSuggestions';
import { CoachingModePicker } from '../components/dashboard/CoachingModePicker';
import { FocusHeatmap } from '../components/dashboard/FocusHeatmap';
import { GoalTracker } from '../components/dashboard/GoalTracker';
import type { GoalItem } from '../components/dashboard/GoalTracker';
import { MemoryTimeline } from '../components/dashboard/MemoryTimeline';
import { MissionControlCard } from '../components/dashboard/MissionControlCard';
import { PluginGrid } from '../components/dashboard/PluginGrid';
import { PredictionCard } from '../components/dashboard/PredictionCard';
import { GlassCard } from '../components/ui/GlassCard';
import { NeonButton } from '../components/ui/NeonButton';
import { useAdaptiveOS } from '../hooks/useAdaptiveOS';
import { useLifeOS } from '../hooks/useLifeOS';
import { advancedMemoryGraph } from '../memory/AdvancedMemoryGraph';
import { useAdaptiveStore } from '../store/adaptiveStore';
import { useAgentStore } from '../store/agentStore';
import { useContextStore } from '../store/contextStore';
import type { SuggestedAction } from '../memory/actionMemory/types';
import { useActionMemoryStore } from '../store/actionMemoryStore';
import { useAssistantStore } from '../store/assistantStore';
import { useTaskStore } from '../store/taskStore';
import { pluginRegistry } from '../plugins/PluginRegistry';
import { colors, spacing, typography } from '../theme';

type DashboardNav = CompositeNavigationProp<
  BottomTabNavigationProp<RootTabParamList, 'Dashboard'>,
  NativeStackNavigationProp<PrivacyStackParamList>
>;

export function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<DashboardNav>();
  const { snapshot, isLoading, refresh, predictNextAction } = useAdaptiveOS();
  const {
    plan,
    performance,
    weeklyReport,
    generatePlan,
  } = useLifeOS();

  const coachingNudges = useAdaptiveStore(s => s.coachingNudges);
  const coachingMode = useAdaptiveStore(s => s.coachingMode);
  const setCoachingMode = useAdaptiveStore(s => s.setCoachingMode);
  const analyticsReport = useAdaptiveStore(s => s.analyticsReport);
  const generateReport = useAdaptiveStore(s => s.generateReport);
  const memoryTimeline = useAdaptiveStore(s => s.memoryTimeline);
  const plugins = useAdaptiveStore(s => s.plugins);
  const collaborationSessions = useAdaptiveStore(s => s.collaborationSessions);
  const runCollaboration = useAdaptiveStore(s => s.runCollaboration);

  const analysis = useContextStore(s => s.analysis);
  const contextInsights = useContextStore(s => s.insights);
  const tasks = useTaskStore(s => s.tasks);
  const runWorkflow = useAgentStore(s => s.runWorkflow);
  const specialists = useAgentStore(s => s.listSpecialists)();
  const actionMemory = useActionMemoryStore(s => s.snapshot);
  const sendMessage = useAssistantStore(s => s.sendMessage);

  const focusScore = snapshot?.productivityScore ?? analysis?.focusScore ?? 0;
  const heatmapScores = analyticsReport?.heatmap ?? contextInsights.slice(0, 7).map(i => i.focusScore) ?? [45, 55, 60, 58, 62, 50, focusScore];

  const goalNodes = advancedMemoryGraph.semanticSearch('goal').nodes.filter(
    n => n.type === 'goal',
  );
  const goals: GoalItem[] = goalNodes.slice(0, 5).map((node, i) => ({
    id: node.id,
    title: node.label,
    progress: 0.2 + ((i * 0.15) % 0.8),
    target: node.description ?? 'Ongoing',
  }));

  const handleSuggestion = useCallback(
    (s: { workflowId?: string }) => {
      if (s.workflowId) void runWorkflow(s.workflowId);
    },
    [runWorkflow],
  );

  const handleMemoryAction = useCallback(
    (action: SuggestedAction) => {
      if (action.prompt) void sendMessage(action.prompt);
    },
    [sendMessage],
  );

  const openStoredMemory = useCallback(() => {
    navigation.navigate('Privacy', { screen: 'StoredMemory' });
  }, [navigation]);

  const activeTasks = tasks.filter(t => !t.completed).length;

  return (
    <ScrollView
      style={styles.screen}
      refreshControl={
        <RefreshControl
          refreshing={isLoading}
          onRefresh={() => void refresh()}
          tintColor={colors.neonCyan}
        />
      }
      contentContainerStyle={{
        paddingTop: insets.top + spacing.xl,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: spacing.lg,
      }}>
      <Text style={styles.badge}>STEP 10 · MISSION CONTROL</Text>
      <Text style={styles.title}>Mission Control</Text>
      <Text style={styles.subtitle}>
        Predictive intelligence · adaptive coaching · memory graph
      </Text>

      <MissionControlCard
        productivityScore={focusScore}
        burnoutRisk={snapshot?.burnoutRisk ?? 0}
        nextAction={predictNextAction()}
        agentCount={specialists.length}
      />

      {actionMemory ? (
        <GlassCard glow style={styles.card}>
          <ActionMemoryCard
            headline={actionMemory.summary.headline}
            bullets={actionMemory.summary.bullets}
            suggestions={actionMemory.suggestions}
            onRunSuggestion={handleMemoryAction}
            onViewStored={openStoredMemory}
          />
        </GlassCard>
      ) : null}

      <GlassCard glow style={styles.card}>
        <PredictionCard predictions={snapshot?.predictions ?? []} />
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>AI coaching mode</Text>
        <CoachingModePicker
          selected={coachingMode}
          onSelect={m => void setCoachingMode(m)}
        />
        {coachingNudges.slice(0, 2).map(n => (
          <Text key={n.id} style={styles.coachLine}>
            {n.title}: {n.message}
          </Text>
        ))}
      </GlassCard>

      <GlassCard style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.sectionTitle}>Daily plan</Text>
          <NeonButton label="Generate" onPress={() => generatePlan()} />
        </View>
        {plan ? (
          <Text style={styles.muted}>{plan.summary}</Text>
        ) : (
          <Text style={styles.muted}>Adaptive planner ready</Text>
        )}
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Focus heatmap</Text>
        <FocusHeatmap scores={heatmapScores} />
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Goals</Text>
        <GoalTracker goals={goals} />
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Memory timeline</Text>
        <MemoryTimeline entries={memoryTimeline} />
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Distraction & workload</Text>
        <Text style={styles.stat}>
          {activeTasks} active tasks · focus {focusScore}/100
        </Text>
        {performance ? (
          <Text style={styles.muted}>{performance.narrative}</Text>
        ) : null}
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Personalized recommendations</Text>
        {(snapshot?.recommendations ?? []).slice(0, 4).map(r => (
          <Text key={r.id} style={styles.recLine}>
            • {r.title}: {r.body}
          </Text>
        ))}
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Suggested automations</Text>
        <AutomationSuggestions
          suggestions={(snapshot?.recommendations ?? [])
            .filter(r => r.workflowId)
            .map(r => ({
              id: r.id,
              title: r.title,
              description: r.body,
              reason: r.body,
              confidence: r.priority / 10,
              category: 'productivity' as const,
              workflowId: r.workflowId,
            }))}
          onRun={handleSuggestion}
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.sectionTitle}>Agent collaboration</Text>
          <NeonButton
            label="Sync agents"
            onPress={() => void runCollaboration('workload balance')}
          />
        </View>
        {collaborationSessions[0] ? (
          <Text style={styles.muted}>{collaborationSessions[0].summary}</Text>
        ) : (
          <Text style={styles.muted}>
            Agents negotiate priorities when workload spikes.
          </Text>
        )}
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
        <Text style={styles.sectionTitle}>Plugin ecosystem</Text>
        <PluginGrid
          plugins={plugins}
          onToggle={(id, enabled) => void pluginRegistry.setEnabled(id, enabled)}
        />
      </GlassCard>

      {analyticsReport ? (
        <GlassCard style={styles.card}>
          <Text style={styles.sectionTitle}>Weekly AI report</Text>
          <Text style={styles.stat}>
            Focus trend: {analyticsReport.focusTrend} · {analyticsReport.tasksCompleted}/
            {analyticsReport.tasksTotal} tasks
          </Text>
          {analyticsReport.aiInsights.slice(0, 3).map((line, i) => (
            <Text key={i} style={styles.recLine}>
              {line}
            </Text>
          ))}
        </GlassCard>
      ) : (
        <NeonButton
          label="Generate weekly AI report"
          onPress={() => void generateReport()}
        />
      )}

      {weeklyReport ? (
        <GlassCard>
          <Text style={styles.sectionTitle}>Behavioral weekly</Text>
          <Text style={styles.stat}>
            Avg focus {weeklyReport.avgFocusScore}/100
          </Text>
        </GlassCard>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  badge: { ...typography.label, color: colors.neonPurple, marginBottom: spacing.sm },
  title: { ...typography.hero, color: colors.textPrimary, fontSize: 24 },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: spacing.lg,
    marginTop: spacing.xs,
  },
  card: { marginBottom: spacing.lg },
  sectionTitle: {
    ...typography.subtitle,
    color: colors.neonCyan,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  muted: { ...typography.body, color: colors.textMuted, fontSize: 13 },
  stat: { ...typography.body, color: colors.textSecondary, fontSize: 14 },
  coachLine: {
    ...typography.body,
    color: colors.neonPink,
    fontSize: 12,
    marginTop: spacing.sm,
  },
  recLine: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  agentRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  agentName: { ...typography.subtitle, color: colors.textPrimary, fontSize: 14 },
  agentDesc: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
    textTransform: 'none',
    letterSpacing: 0,
  },
});
