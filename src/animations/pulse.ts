import {
  Easing,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export const PULSE_DURATION = 1400;

export function createPulseAnimation(scaleFrom = 1, scaleTo = 1.08) {
  'worklet';
  return withRepeat(
    withSequence(
      withTiming(scaleTo, {
        duration: PULSE_DURATION / 2,
        easing: Easing.inOut(Easing.ease),
      }),
      withTiming(scaleFrom, {
        duration: PULSE_DURATION / 2,
        easing: Easing.inOut(Easing.ease),
      }),
    ),
    -1,
    false,
  );
}
