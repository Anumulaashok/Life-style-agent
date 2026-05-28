import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PersonalityMode } from '../../intelligence/emotional/types';
import { colors, radius, spacing, typography } from '../../theme';

const MODES: { id: PersonalityMode; label: string; emoji: string }[] = [
  { id: 'motivational', label: 'Motivational', emoji: '🔥' },
  { id: 'strict_accountability', label: 'Strict', emoji: '📋' },
  { id: 'chill_hacker', label: 'Chill', emoji: '😎' },
  { id: 'executive_assistant', label: 'Executive', emoji: '💼' },
];

interface PersonalityModePickerProps {
  selected: PersonalityMode;
  onSelect: (mode: PersonalityMode) => void;
}

export function PersonalityModePicker({
  selected,
  onSelect,
}: PersonalityModePickerProps) {
  return (
    <View style={styles.row}>
      {MODES.map(mode => {
        const active = selected === mode.id;
        return (
          <Pressable
            key={mode.id}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onSelect(mode.id)}>
            <Text style={styles.emoji}>{mode.emoji}</Text>
            <Text style={[styles.label, active && styles.labelActive]}>
              {mode.label}
            </Text>
          </Pressable>
        );
      })}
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.backgroundElevated,
  },
  chipActive: {
    borderColor: colors.neonCyan,
    backgroundColor: 'rgba(0,255,255,0.1)',
  },
  emoji: {
    fontSize: 14,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'none',
    letterSpacing: 0,
  },
  labelActive: {
    color: colors.neonCyan,
  },
});
