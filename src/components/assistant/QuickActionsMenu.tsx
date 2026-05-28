import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { useAssistantStore } from '../../store/assistantStore';
import { colors, radius, spacing, typography } from '../../theme';

const ACTIONS = [
  { id: 'focus', label: 'Focus mode', emoji: '🎯' },
  { id: 'task', label: 'New task', emoji: '✅' },
  { id: 'voice', label: 'Voice (soon)', emoji: '🎙️' },
  { id: 'snooze', label: 'Snooze nudges', emoji: '😴' },
];

interface QuickActionsMenuProps {
  onAction: (actionId: string) => void;
}

export function QuickActionsMenu({ onAction }: QuickActionsMenuProps) {
  const visible = useAssistantStore(state => state.quickActionsVisible);

  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      entering={FadeInDown.duration(180)}
      exiting={FadeOutDown.duration(140)}
      style={styles.menu}>
      {ACTIONS.map(action => (
        <Pressable
          key={action.id}
          style={({ pressed }) => [
            styles.item,
            pressed && styles.itemPressed,
          ]}
          onPress={() => onAction(action.id)}>
          <Text style={styles.emoji}>{action.emoji}</Text>
          <Text style={styles.label}>{action.label}</Text>
        </Pressable>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  menu: {
    position: 'absolute',
    right: 0,
    bottom: 76,
    backgroundColor: colors.backgroundElevated,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: spacing.sm,
    minWidth: 160,
    gap: spacing.xs,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  itemPressed: {
    backgroundColor: colors.surface,
  },
  emoji: {
    fontSize: 16,
  },
  label: {
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 14,
  },
});
