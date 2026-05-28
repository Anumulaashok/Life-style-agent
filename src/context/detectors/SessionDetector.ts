import type { ForegroundAppContext } from '../types';

export interface SessionInsight {
  isLongSession: boolean;
  isExcessiveDistraction: boolean;
  sessionMinutes: number;
  message?: string;
}

const LONG_WORK_MS = 90 * 60 * 1000;
const LONG_DISTRACTION_MS = 25 * 60 * 1000;

export class SessionDetector {
  static analyze(foreground?: ForegroundAppContext): SessionInsight {
    if (!foreground) {
      return {
        isLongSession: false,
        isExcessiveDistraction: false,
        sessionMinutes: 0,
      };
    }

    const sessionMinutes = Math.floor(foreground.sessionDurationMs / 60_000);

    if (
      foreground.category === 'distraction' &&
      foreground.sessionDurationMs >= LONG_DISTRACTION_MS
    ) {
      return {
        isLongSession: true,
        isExcessiveDistraction: true,
        sessionMinutes,
        message: `${foreground.appName} for ${sessionMinutes} min — research mode or procrastination mode? 👀`,
      };
    }

    if (
      (foreground.category === 'development' || foreground.category === 'work') &&
      foreground.sessionDurationMs >= LONG_WORK_MS
    ) {
      return {
        isLongSession: true,
        isExcessiveDistraction: false,
        sessionMinutes,
        message:
          'Time to stretch before your back submits a resignation letter. 🧘',
      };
    }

    return {
      isLongSession: sessionMinutes >= 45,
      isExcessiveDistraction: false,
      sessionMinutes,
    };
  }
}
