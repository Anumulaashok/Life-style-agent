import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type { AssistantStatus } from '../../store/assistantStore';
import { colors, radius } from '../../theme';

interface AssistantAvatarProps {
  status: AssistantStatus;
  size?: number;
}

export function AssistantAvatar({ status, size = 36 }: AssistantAvatarProps) {
  const glow = useSharedValue(0.4);

  useEffect(() => {
    if (status === 'streaming' || status === 'thinking') {
      glow.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 500 }),
          withTiming(0.4, { duration: 500 }),
        ),
        -1,
        false,
      );
    } else {
      glow.value = withTiming(0.5, { duration: 200 });
    }
  }, [status, glow]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ scale: 0.92 + glow.value * 0.12 }],
  }));

  const statusColor =
    status === 'streaming' || status === 'thinking'
      ? colors.neonCyan
      : status === 'listening'
        ? colors.neonGreen
        : colors.neonPurple;

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Animated.View
        style={[
          styles.ring,
          { width: size, height: size, borderRadius: size / 2, borderColor: statusColor },
          ringStyle,
        ]}
      />
      <View
        style={[
          styles.core,
          {
            width: size - 8,
            height: size - 8,
            borderRadius: (size - 8) / 2,
          },
        ]}>
        <Text style={[styles.label, { fontSize: size * 0.32 }]}>LP</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
  },
  core: {
    backgroundColor: colors.bubbleGradientEnd,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  label: {
    color: colors.textPrimary,
    fontWeight: '800',
  },
});
