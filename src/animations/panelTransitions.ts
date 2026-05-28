import { withSpring, withTiming } from 'react-native-reanimated';

export const PANEL_SPRING = {
  damping: 18,
  stiffness: 220,
  mass: 0.8,
};

export function openPanelProgress() {
  'worklet';
  return withSpring(1, PANEL_SPRING);
}

export function closePanelProgress() {
  'worklet';
  return withTiming(0, { duration: 220 });
}
