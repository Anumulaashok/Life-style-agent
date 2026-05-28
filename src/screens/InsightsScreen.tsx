import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProductivityTimeline } from '../components/context/ProductivityTimeline';
import { GlassCard } from '../components/ui/GlassCard';
import { useContextEngine } from '../hooks/useContextEngine';
import { contextEngine } from '../context/ContextEngine';
import { intelligenceEngine, type IntelligenceReport } from '../analytics/IntelligenceEngine';
import { colors, spacing, typography } from '../theme';

export function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const { analysis, insights, timeline, snapshot, isSupported } =
    useContextEngine();
  const [intel, setIntel] = useState<IntelligenceReport | null>(null);

  useEffect(() => {
    void intelligenceEngine.generateFullReport().then(setIntel);
  }, []);

  const digest = contextEngine.getNotificationDigest();
  const focusScore = analysis?.focusScore ?? insights[0]?.focusScore ?? 0;
  const workMinutes = analysis?.dailyInsight.workMinutes ?? insights[0]?.workMinutes ?? 0;
  const distractionMinutes =
    analysis?.dailyInsight.distractionMinutes ?? insights[0]?.distractionMinutes ?? 0;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.xl,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: spacing.lg,
      }}>
      <Text style={styles.badge}>STEP 10 · INTELLIGENCE</Text>
      <Text style={styles.title}>Insights</Text>
      <Text style={styles.subtitle}>
        {isSupported
          ? 'Live productivity signals from your device'
          : 'Context awareness is Android-only'}
      </Text>

      <GlassCard glow>
        <Text style={styles.metric}>{focusScore}/100</Text>
        <Text style={styles.label}>Focus score today</Text>
        <Text style={styles.meta}>
          {workMinutes}m work · {distractionMinutes}m distraction
        </Text>
        {analysis?.dailyInsight.summary ? (
          <Text style={styles.summary}>{analysis.dailyInsight.summary}</Text>
        ) : null}
      </GlassCard>

      {snapshot?.foregroundApp ? (
        <GlassCard style={styles.card}>
          <Text style={styles.sectionTitle}>Right now</Text>
          <Text style={styles.nowApp}>{snapshot.foregroundApp.appName}</Text>
          <Text style={styles.nowMeta}>
            {snapshot.foregroundApp.category} ·{' '}
            {Math.round(snapshot.foregroundApp.sessionDurationMs / 60_000)}m
            session · {snapshot.activityType}
          </Text>
        </GlassCard>
      ) : null}

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Notification digest</Text>
        <Text style={styles.digest}>{digest.summary}</Text>
        {digest.pendingReplies.length > 0 ? (
          <Text style={styles.digestItem}>
            💬 {digest.pendingReplies.length} apps with possible replies
          </Text>
        ) : null}
        {digest.ignoredImportant.length > 0 ? (
          <Text style={styles.digestItem}>
            ⚠️ {digest.ignoredImportant.length} important alerts waiting
          </Text>
        ) : null}
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Productivity timeline</Text>
        <ProductivityTimeline events={timeline} />
      </GlassCard>

      {intel ? (
        <GlassCard glow style={styles.card}>
          <Text style={styles.sectionTitle}>AI optimizations</Text>
          {intel.optimizations.map((line, i) => (
            <Text key={i} style={styles.optLine}>
              • {line}
            </Text>
          ))}
          {intel.weekly?.aiInsights?.[0] ? (
            <Text style={styles.weeklyHeadline}>{intel.weekly.aiInsights[0]}</Text>
          ) : null}
        </GlassCard>
      ) : null}

      {insights.length > 0 ? (
        <GlassCard>
          <Text style={styles.sectionTitle}>Daily reports</Text>
          {insights.slice(0, 5).map(insight => (
            <View key={insight.id} style={styles.insightRow}>
              <Text style={styles.insightDate}>{insight.date}</Text>
              <Text style={styles.insightScore}>
                Focus {insight.focusScore}/100
              </Text>
              <Text style={styles.insightSummary}>{insight.summary}</Text>
            </View>
          ))}
        </GlassCard>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  badge: {
    ...typography.label,
    color: colors.neonPurple,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.hero,
    color: colors.textPrimary,
    fontSize: 24,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: spacing.lg,
    marginTop: spacing.xs,
  },
  metric: {
    ...typography.hero,
    color: colors.neonCyan,
    fontSize: 36,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textTransform: 'none',
    letterSpacing: 0,
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
    textTransform: 'none',
    letterSpacing: 0,
  },
  summary: {
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 14,
    marginTop: spacing.md,
  },
  card: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.subtitle,
    color: colors.neonCyan,
    marginBottom: spacing.md,
  },
  nowApp: {
    ...typography.title,
    color: colors.textPrimary,
    fontSize: 18,
  },
  nowMeta: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
    textTransform: 'none',
    letterSpacing: 0,
  },
  digest: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
  },
  digestItem: {
    ...typography.caption,
    color: colors.neonPink,
    marginTop: spacing.sm,
    textTransform: 'none',
    letterSpacing: 0,
  },
  insightRow: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  insightDate: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
  },
  insightScore: {
    ...typography.subtitle,
    color: colors.neonGreen,
    marginTop: spacing.xs,
  },
  insightSummary: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: spacing.xs,
  },
  optLine: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: spacing.xs,
  },
  weeklyHeadline: {
    color: colors.neonGreen,
    fontSize: 13,
    marginTop: spacing.md,
  },
});
