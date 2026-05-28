import { useCallback } from 'react';
import { runOnJS, useSharedValue, withSpring } from 'react-native-reanimated';

import { useAssistantStore } from '../store/assistantStore';
import { BUBBLE_SIZE, SCREEN_HEIGHT } from '../utils/dimensions';
import { clampY, snapToNearestEdge } from '../utils/snapToEdge';

const SPRING_CONFIG = { damping: 20, stiffness: 280 };

export function useMagneticSnap(safeTop: number, safeBottom: number) {
  const setPosition = useAssistantStore(state => state.setPosition);
  const translateX = useSharedValue(useAssistantStore.getState().position.x);
  const translateY = useSharedValue(useAssistantStore.getState().position.y);

  const persistPosition = useCallback(
    (x: number, y: number) => {
      setPosition({ x, y });
    },
    [setPosition],
  );

  const snapToEdge = useCallback(
    (x: number, y: number) => {
      'worklet';
      const minY = safeTop;
      const maxY = SCREEN_HEIGHT - BUBBLE_SIZE - safeBottom;
      const clampedY = clampY(y, minY, maxY);
      const snapped = snapToNearestEdge(x, clampedY);

      translateX.value = withSpring(snapped.x, SPRING_CONFIG);
      translateY.value = withSpring(snapped.y, SPRING_CONFIG);
      runOnJS(persistPosition)(snapped.x, snapped.y);
    },
    [persistPosition, safeBottom, safeTop, translateX, translateY],
  );

  return {
    translateX,
    translateY,
    snapToEdge,
    persistPosition,
  };
}
