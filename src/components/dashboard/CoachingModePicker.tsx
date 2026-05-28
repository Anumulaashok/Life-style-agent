import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CoachingMode } from '../../coaching/BehavioralCoachingEngine';
import { colors, radius, spacing, typography } from '../../theme';

const MODES: { id: CoachingMode; label: string; emoji: string }[] = [
  { id: 'strict_discipline', label: 'Strict', emoji: '⚡' },
  { id: 'motivational', label: 'Motivate', emoji: '🔥' },
  { id: 'calm_assistant', label: 'Calm', emoji: '🌿' },
  { id: 'executive_operator', label: 'Executive', emoji: '👔' },
];

interface CoachingModePickerProps {
  selected: CoachingMode;
  onSelect: (mode: CoachingMode) => void;
}

export function CoachingModePicker({ selected, onSelect }: CoachingModePickerProps) {
  return (
    <View style={styles.row}>
      {MODES.map(m => (
        <Pressable
          key={m.id}
          style={[styles.chip, selected === m.id && styles.chipActive]}
          onPress={() => onSelect(m.id)}>
          <Text style={styles.emoji}>{m.emoji}</Text>
          <Text style={[styles.label, selected === m.id && styles.labelActive]}>
            {m.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    alignItems: 'center',
    minWidth: 72,
  },
  chipActive: {
    borderColor: colors.neonPink,
    backgroundColor: colors.neonPink + '18',
  },
  emoji: { fontSize: 16 },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  labelActive: { color: colors.neonPink },
});
