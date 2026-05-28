import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { RecordedWorkflow } from '../../execution/types';
import { colors, radius, spacing, typography } from '../../theme';

interface WorkflowRecorderPanelProps {
  isRecording: boolean;
  workflows: RecordedWorkflow[];
  onStart: (name: string) => void;
  onStop: () => void;
}

export function WorkflowRecorderPanel({
  isRecording,
  workflows,
  onStart,
  onStop,
}: WorkflowRecorderPanelProps) {
  const [name, setName] = useState('Daily standup flow');

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Workflow recorder</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Workflow name"
        placeholderTextColor={colors.textMuted}
      />
      <Pressable
        style={[styles.btn, isRecording && styles.btnActive]}
        onPress={() => (isRecording ? onStop() : onStart(name))}>
        <Text style={styles.btnText}>
          {isRecording ? '■ Stop recording' : '● Record workflow'}
        </Text>
      </Pressable>
      {workflows.slice(0, 3).map(wf => (
        <View key={wf.id} style={styles.wfRow}>
          <Text style={styles.wfName}>{wf.name}</Text>
          <Text style={styles.wfMeta}>
            {wf.steps.length} steps · played {wf.playCount}x
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.sm },
  title: {
    ...typography.subtitle,
    color: colors.neonGreen,
    marginBottom: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  btn: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.neonGreen,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  btnActive: {
    backgroundColor: colors.neonPink + '22',
    borderColor: colors.neonPink,
  },
  btnText: { color: colors.neonGreen, fontWeight: '600' },
  wfRow: {
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
  },
  wfName: { color: colors.textPrimary, fontSize: 14 },
  wfMeta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
});
