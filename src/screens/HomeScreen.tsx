import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useShallow } from 'zustand/react/shallow';

import { GlassCard } from '../components/ui/GlassCard';
import { SectionHeader } from '../components/ui/SectionHeader';
import { isGeminiConfigured } from '../config/env';
import { useApprovalStore } from '../store/approvalStore';
import { useAssistantStore } from '../store/assistantStore';
import { useContextStore } from '../store/contextStore';
import { useTaskStore } from '../store/taskStore';
import { colors, radius, spacing, typography } from '../theme';
import type { RootTabParamList } from '../navigation/types';

const QUICK_ACTIONS = [
  { id: 'focus', title: 'Focus Sprint', subtitle: '25 min', icon: '🎯' },
  { id: 'tasks', title: 'Smart Tasks', subtitle: 'AI sorted', icon: '✨' },
  { id: 'voice', title: 'Voice Mode', subtitle: 'Live', icon: '🎙️' },
  { id: 'memory', title: 'AI Memory', subtitle: 'Active', icon: '🧠' },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const STATUS_COLOR: Record<string, string> = {
  executed: colors.success,
  rejected: colors.neonPink,
  failed: colors.danger,
  undone: colors.textMuted,
};

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const personalityBanner = useAssistantStore(state => state.personalityBanner);
  const status = useAssistantStore(state => state.status);
  const expandPanel = useAssistantStore(state => state.expandPanel);
  const runQuickActionById = useAssistantStore(state => state.runQuickActionById);

  const tasks = useTaskStore(
    useShallow(state => state.tasks.filter(t => !t.completed).slice(0, 4)),
  );
  const productivityScore = useTaskStore(state => state.productivityScore);
  const focusRecommendation = useTaskStore(state => state.lastFocusRecommendation);
  const snapshot = useContextStore(s => s.snapshot);
  const analysis = useContextStore(s => s.analysis);
  const permissions = useContextStore(s => s.permissions);
  const recentActivity = useApprovalStore(useShallow(s => s.history.slice(0, 3)));

  const contextReady =
    permissions.accessibility || permissions.usageStats;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + 120 },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <Text style={styles.badge}>LIFEPILOT OS · STEP 10</Text>
        <Text style={styles.greeting}>{getGreeting()}, Commander</Text>
        <Text style={styles.subGreeting}>
          {contextReady
            ? 'Context-aware — observing your digital behavior locally.'
            : 'Enable permissions in Privacy tab for context awareness.'}
        </Text>
      </View>

      <GlassCard glow style={styles.statusCard}>
        <Text style={styles.statusLabel}>Assistant status</Text>
        <Text style={styles.statusValue}>
          {status === 'idle'
            ? isGeminiConfigured()
              ? '● Gemini online'
              : '● Demo mode'
            : `● ${status}`}
        </Text>
        <Text style={styles.statusHint}>{personalityBanner}</Text>
        {snapshot?.foregroundApp ? (
          <Text style={styles.contextLine}>
            Now: {snapshot.foregroundApp.appName} ({snapshot.foregroundApp.category})
            {analysis?.state ? ` · ${analysis.state}` : ''}
          </Text>
        ) : null}
        {analysis?.focusScore != null ? (
          <Text style={styles.score}>
            Context focus score: {analysis.focusScore}/100
          </Text>
        ) : null}
        {productivityScore > 0 ? (
          <Text style={styles.score}>
            Productivity score: {productivityScore}/100
          </Text>
        ) : null}
        {focusRecommendation ? (
          <Text style={styles.focusHint}>{focusRecommendation}</Text>
        ) : null}
        <Text style={styles.hintLink} onPress={expandPanel}>
          Open assistant →
        </Text>
        <Text
          style={styles.hintLink}
          onPress={() => void runQuickActionById('plan_day')}>
          Plan my day with AI →
        </Text>
      </GlassCard>

      <SectionHeader
        title="Today's missions"
        subtitle={`${tasks.length} active AI tasks`}
      />
      <GlassCard>
        {tasks.length === 0 ? (
          <Text style={styles.emptyTasks}>
            Tell LifePilot what you need to do — it will generate smart tasks.
          </Text>
        ) : (
          tasks.map((task, index) => (
            <View
              key={task.id}
              style={[
                styles.taskRow,
                index < tasks.length - 1 && styles.taskBorder,
              ]}>
              <Text style={styles.taskIcon}>
                {task.priority === 'high' ? '🔥' : '○'}
              </Text>
              <View style={styles.taskBody}>
                <Text style={styles.taskTitle}>{task.title}</Text>
                <Text style={styles.taskMeta}>
                  {task.category} · {task.estimatedMinutes}m · {task.priority}
                </Text>
              </View>
            </View>
          ))
        )}
      </GlassCard>

      <SectionHeader title="Quick actions" subtitle="Gemini workflows" />
      <View style={styles.actionGrid}>
        {QUICK_ACTIONS.map(action => (
          <GlassCard key={action.id} style={styles.actionCard}>
            <Text style={styles.actionIcon}>{action.icon}</Text>
            <Text style={styles.actionTitle}>{action.title}</Text>
            <Text style={styles.actionSubtitle}>{action.subtitle}</Text>
          </GlassCard>
        ))}
      </View>

      {recentActivity.length > 0 ? (
        <>
          <SectionHeader title="Recent activity" subtitle="Last agent actions" />
          <GlassCard style={styles.activityCard}>
            {recentActivity.map((action, index) => (
              <View
                key={action.id}
                style={[
                  styles.activityRow,
                  index < recentActivity.length - 1 && styles.activityBorder,
                ]}>
                <View
                  style={[
                    styles.activityDot,
                    { backgroundColor: STATUS_COLOR[action.status] ?? colors.textMuted },
                  ]}
                />
                <View style={styles.activityBody}>
                  <Text style={styles.activityTitle} numberOfLines={1}>
                    {action.title}
                  </Text>
                  <Text style={styles.activityMeta}>
                    {action.agentId} · {action.status}
                  </Text>
                </View>
              </View>
            ))}
            <Pressable
              onPress={() =>
                navigation.navigate('Agents', { screen: 'ActionAudit' })
              }>
              <Text style={styles.activityLink}>View audit log →</Text>
            </Pressable>
          </GlassCard>
        </>
      ) : null}

      <GlassCard style={styles.footerCard}>
        <Text style={styles.footerTitle}>Agent architecture</Text>
        <Text style={styles.footerText}>
          BaseAgent · AgentManager · Memory · Tools · Workflows · Personality
          engine — ready for autonomous agents in Step 3+.
        </Text>
      </GlassCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
  },
  hero: {
    marginBottom: spacing.xl,
  },
  badge: {
    ...typography.label,
    color: colors.neonCyan,
    marginBottom: spacing.sm,
  },
  greeting: {
    ...typography.hero,
    color: colors.textPrimary,
  },
  subGreeting: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  statusCard: {
    marginBottom: spacing.xl,
  },
  statusLabel: {
    ...typography.label,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  statusValue: {
    ...typography.subtitle,
    color: colors.neonGreen,
    marginBottom: spacing.xs,
  },
  statusHint: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
  },
  contextLine: {
    ...typography.caption,
    color: colors.neonPurple,
    marginTop: spacing.sm,
    textTransform: 'none',
    letterSpacing: 0,
  },
  score: {
    ...typography.caption,
    color: colors.neonPurple,
    marginTop: spacing.sm,
    textTransform: 'none',
    letterSpacing: 0,
  },
  focusHint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
    textTransform: 'none',
    letterSpacing: 0,
  },
  hintLink: {
    ...typography.caption,
    color: colors.neonCyan,
    marginTop: spacing.md,
    textTransform: 'none',
    letterSpacing: 0,
  },
  emptyTasks: {
    ...typography.body,
    color: colors.textMuted,
    fontSize: 14,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  taskBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  taskIcon: {
    fontSize: 16,
    width: 24,
  },
  taskBody: {
    flex: 1,
  },
  taskTitle: {
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 14,
  },
  taskMeta: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
    textTransform: 'none',
    letterSpacing: 0,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  actionCard: {
    width: '47%',
    minHeight: 110,
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: spacing.sm,
  },
  actionTitle: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontSize: 15,
  },
  actionSubtitle: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
    textTransform: 'none',
    letterSpacing: 0,
  },
  activityCard: { marginBottom: spacing.xl },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  activityBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  activityDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  activityBody: { flex: 1 },
  activityTitle: { ...typography.body, color: colors.textPrimary, fontSize: 13 },
  activityMeta: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
    marginTop: 2,
  },
  activityLink: {
    ...typography.caption,
    color: colors.neonCyan,
    marginTop: spacing.md,
    textTransform: 'none',
    letterSpacing: 0,
  },
  footerCard: {
    marginBottom: spacing.xxl,
  },
  footerTitle: {
    ...typography.subtitle,
    color: colors.neonPurple,
    marginBottom: spacing.sm,
  },
  footerText: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
});
