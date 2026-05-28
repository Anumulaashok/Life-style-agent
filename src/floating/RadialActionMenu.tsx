import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { RADIAL_ACTIONS } from '../overlay/radialActions';
import type { OverlayActionId } from '../overlay/types';
import { colors, radius, spacing } from '../theme';

interface RadialActionMenuProps {
  visible: boolean;
  onAction: (id: OverlayActionId) => void;
  onDismiss: () => void;
}

const RADIUS = 108;

export function RadialActionMenu({
  visible,
  onAction,
  onDismiss,
}: RadialActionMenuProps) {
  const scale = useSharedValue(0);

  useEffect(() => {
    scale.value = visible ? 1 : 0;
  }, [visible, scale]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: scale.value * 0.85,
  }));

  if (!visible) return null;

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss}>
        <Animated.View style={[styles.backdrop, backdropStyle]} />
      </Pressable>
      <View style={styles.wheel}>
        {RADIAL_ACTIONS.map((action, index) => (
          <RadialChip
            key={action.id}
            action={action}
            index={index}
            total={RADIAL_ACTIONS.length}
            scale={scale}
            onPress={() => {
              onAction(action.id);
              onDismiss();
            }}
          />
        ))}
        <View style={styles.center}>
          <Text style={styles.centerText}>LP</Text>
        </View>
      </View>
    </View>
  );
}

function RadialChip({
  action,
  index,
  total,
  scale,
  onPress,
}: {
  action: (typeof RADIAL_ACTIONS)[number];
  index: number;
  total: number;
  scale: { value: number };
  onPress: () => void;
}) {
  const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
  const x = Math.cos(angle) * RADIUS;
  const y = Math.sin(angle) * RADIUS;

  const chipStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x * scale.value },
      { translateY: y * scale.value },
      { scale: withDelay(index * 30, withSpring(scale.value)) },
    ],
    opacity: scale.value,
  }));

  return (
    <Animated.View style={[styles.chipWrap, chipStyle]}>
      <Pressable style={styles.chip} onPress={onPress}>
        <Text style={styles.emoji}>{action.emoji}</Text>
        <Text style={styles.label}>{action.label}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    ...StyleSheet.absoluteFill,
    zIndex: 10001,
    elevation: 10001,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  wheel: {
    width: RADIUS * 2 + 80,
    height: RADIUS * 2 + 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipWrap: {
    position: 'absolute',
  },
  chip: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: 'rgba(15,23,42,0.95)',
    borderWidth: 1,
    borderColor: colors.neonCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 16,
  },
  label: {
    fontSize: 8,
    color: colors.textSecondary,
    marginTop: 2,
  },
  center: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.neonCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    color: colors.background,
    fontWeight: '800',
    fontSize: 14,
  },
});
