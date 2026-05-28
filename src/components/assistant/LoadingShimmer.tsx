import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius, spacing } from '../../theme';

export function LoadingShimmer() {
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.9, { duration: 700 }),
      -1,
      true,
    );
  }, [opacity]);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[styles.bar, animStyle]}>
      <View style={styles.line} />
      <View style={[styles.line, styles.lineShort]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    padding: spacing.md,
    gap: spacing.sm,
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    width: 160,
  },
  line: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceBorder,
    width: '100%',
  },
  lineShort: {
    width: '65%',
  },
});
