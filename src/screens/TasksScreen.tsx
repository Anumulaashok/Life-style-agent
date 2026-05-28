import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import { NeonButton } from '../components/ui/NeonButton';
import { isGeminiConfigured } from '../config/env';
import { useAssistantStore } from '../store/assistantStore';
import { useTaskStore } from '../store/taskStore';
import { colors, spacing, typography, radius } from '../theme';

export function TasksScreen() {
  const insets = useSafeAreaInsets();
  const tasks = useTaskStore(state => state.tasks);
  const isParsing = useTaskStore(state => state.isParsing);
  const toggleTask = useTaskStore(state => state.toggleTask);
  const productivityScore = useTaskStore(state => state.productivityScore);
  const focusRecommendation = useTaskStore(state => state.lastFocusRecommendation);
  const parseTasksFromMessage = useAssistantStore(s => s.parseTasksFromMessage);

  const [input, setInput] = useState('');

  const handleGenerate = async () => {
    if (!input.trim()) {
      return;
    }
    await parseTasksFromMessage(input.trim());
    setInput('');
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.xl,
        paddingBottom: insets.bottom + 120,
        paddingHorizontal: spacing.lg,
      }}>
      <Text style={styles.title}>AI Task Intelligence</Text>
      <Text style={styles.subtitle}>
        {isGeminiConfigured()
          ? 'Powered by Gemini — natural language to prioritized tasks'
          : 'Add GEMINI_API_KEY for AI task parsing'}
      </Text>

      {productivityScore > 0 ? (
        <GlassCard style={styles.scoreCard}>
          <Text style={styles.scoreLabel}>Productivity score</Text>
          <Text style={styles.scoreValue}>{productivityScore}/100</Text>
          {focusRecommendation ? (
            <Text style={styles.scoreHint}>{focusRecommendation}</Text>
          ) : null}
        </GlassCard>
      ) : null}

      <GlassCard style={styles.inputCard}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="e.g. finish backend APIs, gym, prepare interview"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          multiline
        />
        <NeonButton
          label={isParsing ? 'Parsing...' : 'Generate tasks with AI'}
          onPress={() => void handleGenerate()}
        />
        {isParsing ? (
          <ActivityIndicator color={colors.neonCyan} style={styles.loader} />
        ) : null}
      </GlassCard>

      {tasks.length === 0 ? (
        <GlassCard>
          <Text style={styles.empty}>
            No tasks yet. Brain-dump your day above or chat with the floating
            assistant.
          </Text>
        </GlassCard>
      ) : (
        tasks.map(task => (
          <Pressable key={task.id} onPress={() => toggleTask(task.id)}>
            <GlassCard
              style={[styles.taskCard, task.completed && styles.taskDone]}>
              <View style={styles.taskHeader}>
                <Text style={styles.taskIcon}>
                  {task.completed ? '✓' : task.priority === 'high' ? '🔥' : '○'}
                </Text>
                <Text
                  style={[
                    styles.taskTitle,
                    task.completed && styles.taskTitleDone,
                  ]}>
                  {task.title}
                </Text>
              </View>
              <Text style={styles.taskMeta}>
                {task.category} · {task.estimatedMinutes} min · order #
                {task.suggestedOrder}
                {task.deadlineHint ? ` · ${task.deadlineHint}` : ''}
              </Text>
              {task.aiGenerated ? (
                <Text style={styles.aiTag}>AI generated</Text>
              ) : null}
            </GlassCard>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  title: {
    ...typography.hero,
    color: colors.textPrimary,
    fontSize: 24,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: spacing.lg,
  },
  scoreCard: {
    marginBottom: spacing.lg,
  },
  scoreLabel: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
  },
  scoreValue: {
    ...typography.hero,
    color: colors.neonCyan,
    fontSize: 28,
    marginTop: spacing.xs,
  },
  scoreHint: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    textTransform: 'none',
    letterSpacing: 0,
  },
  inputCard: {
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  input: {
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: spacing.md,
    minHeight: 80,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  loader: {
    marginTop: spacing.sm,
  },
  empty: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
  },
  taskCard: {
    marginBottom: spacing.md,
  },
  taskDone: {
    opacity: 0.65,
  },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  taskIcon: {
    fontSize: 16,
  },
  taskTitle: {
    ...typography.subtitle,
    color: colors.textPrimary,
    flex: 1,
    fontSize: 15,
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  taskMeta: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
    textTransform: 'none',
    letterSpacing: 0,
  },
  aiTag: {
    ...typography.caption,
    color: colors.neonPurple,
    marginTop: spacing.xs,
    textTransform: 'none',
    letterSpacing: 0,
  },
});
