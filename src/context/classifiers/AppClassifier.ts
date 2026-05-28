import type { AppCategory, ForegroundAppContext } from '../types';

const DISTRACTION_PACKAGES = new Set([
  'com.google.android.youtube',
  'com.instagram.android',
  'com.twitter.android',
  'com.facebook.katana',
  'com.zhiliaoapp.musically',
  'com.snapchat.android',
  'com.reddit.frontpage',
]);

const WORK_PACKAGES = new Set([
  'com.slack',
  'com.google.android.gm',
  'com.microsoft.office.outlook',
  'com.notion.id',
  'com.todoist',
]);

export class AppClassifier {
  static classify(packageName: string, nativeCategory?: string): AppCategory {
    if (nativeCategory && isAppCategory(nativeCategory)) {
      return nativeCategory;
    }
    if (DISTRACTION_PACKAGES.has(packageName) || packageName.includes('youtube')) {
      return 'distraction';
    }
    if (WORK_PACKAGES.has(packageName) || packageName.includes('slack')) {
      return 'work';
    }
    if (packageName.includes('whatsapp') || packageName.includes('messaging')) {
      return 'communication';
    }
    if (packageName.includes('studio') || packageName.includes('termux')) {
      return 'development';
    }
    return 'other';
  }

  static isDistraction(category: AppCategory): boolean {
    return category === 'distraction';
  }

  static isWork(category: AppCategory): boolean {
    return category === 'work' || category === 'development' || category === 'productivity';
  }

  static enrichForeground(
    raw: Partial<ForegroundAppContext> & { packageName: string },
  ): ForegroundAppContext {
    return {
      packageName: raw.packageName,
      appName: raw.appName ?? raw.packageName,
      category: AppClassifier.classify(raw.packageName, raw.category),
      sessionDurationMs: raw.sessionDurationMs ?? 0,
      scrollEventCount: raw.scrollEventCount ?? 0,
    };
  }
}

function isAppCategory(value: string): value is AppCategory {
  return [
    'work',
    'distraction',
    'communication',
    'development',
    'health',
    'productivity',
    'other',
  ].includes(value);
}
