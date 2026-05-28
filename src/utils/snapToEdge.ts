import { BUBBLE_SIZE, EDGE_MARGIN, SCREEN_WIDTH } from './dimensions';

export interface Position {
  x: number;
  y: number;
}

export function snapToNearestEdge(x: number, y: number): Position {
  'worklet';
  const centerX = x + BUBBLE_SIZE / 2;
  const snapLeft = EDGE_MARGIN;
  const snapRight = SCREEN_WIDTH - BUBBLE_SIZE - EDGE_MARGIN;
  const snappedX = centerX < SCREEN_WIDTH / 2 ? snapLeft : snapRight;

  return { x: snappedX, y };
}

export function clampY(y: number, minY: number, maxY: number): number {
  'worklet';
  return Math.min(Math.max(y, minY), maxY);
}
