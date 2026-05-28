import type { ForegroundAppContext } from '../types';

export interface ScrollInsight {
  isExcessiveScrolling: boolean;
  scrollIntensity: 'low' | 'medium' | 'high';
  message?: string;
}

const HIGH_SCROLL_THRESHOLD = 50;
const MEDIUM_SCROLL_THRESHOLD = 25;

export class ScrollDetector {
  static analyze(foreground?: ForegroundAppContext): ScrollInsight {
    const count = foreground?.scrollEventCount ?? 0;

    if (count >= HIGH_SCROLL_THRESHOLD) {
      return {
        isExcessiveScrolling: true,
        scrollIntensity: 'high',
        message:
          'Infinite scroll detected. Your thumb called — it wants a break. 📱',
      };
    }

    if (count >= MEDIUM_SCROLL_THRESHOLD) {
      return {
        isExcessiveScrolling: true,
        scrollIntensity: 'medium',
        message: 'Heavy scrolling session. Intentional or autopilot?',
      };
    }

    return {
      isExcessiveScrolling: false,
      scrollIntensity: 'low',
    };
  }
}
