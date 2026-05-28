import AsyncStorage from '@react-native-async-storage/async-storage';

import { createId } from '../ai/utils/id';
import type { AppCategory } from '../context/types';
import type { LearnedPattern, LearningProfile, UserRoutine } from './types';

const STORAGE_KEY = '@lifepilot/learning-profile';

export class AdaptiveLearningEngine {
  private profile: LearningProfile = {
    routines: [],
    patterns: [],
    productiveHours: [],
    distractionApps: [],
    updatedAt: Date.now(),
  };
  private hydrated = false;

  async hydrate(): Promise<void> {
    if (this.hydrated) return;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) this.profile = JSON.parse(raw) as LearningProfile;
    } catch {
      // ignore
    }
    this.hydrated = true;
  }

  getProfile(): LearningProfile {
    return { ...this.profile, routines: [...this.profile.routines], patterns: [...this.profile.patterns] };
  }

  recordAppSession(
    packageName: string,
    category: AppCategory,
    durationMs: number,
  ): void {
    const hour = new Date().getHours();
    const day = new Date().getDay();

    if (category === 'development' || category === 'work' || category === 'productivity') {
      this.bumpProductiveHour(hour);
    }
    if (category === 'distraction' && durationMs > 5 * 60_000) {
      if (!this.profile.distractionApps.includes(packageName)) {
        this.profile.distractionApps.push(packageName);
      }
      this.upsertPattern('distraction', `distraction:${packageName}`, { packageName }, 0.1);
    }

    const routineLabel =
      category === 'development'
        ? 'coding_session'
        : category === 'work'
          ? 'deep_work'
          : 'app_session';

    this.upsertRoutine(routineLabel, hour, day);
    void this.persist();
  }

  recordAppSwitch(fromPkg: string, toPkg: string): void {
    this.upsertPattern('app_switch', `${fromPkg}->${toPkg}`, { fromPkg, toPkg }, 0.15);
    void this.persist();
  }

  getProductiveHours(): number[] {
    if (this.profile.productiveHours.length === 0) {
      return [9, 10, 11, 14, 15, 16];
    }
    return [...this.profile.productiveHours].sort((a, b) => a - b);
  }

  getLikelyDistractions(): string[] {
    return this.profile.patterns
      .filter(p => p.type === 'distraction')
      .sort((a, b) => b.strength - a.strength)
      .slice(0, 5)
      .map(p => String(p.metadata.packageName ?? p.label));
  }

  private upsertRoutine(label: string, hour: number, day: number): void {
    const existing = this.profile.routines.find(
      r => r.label === label && r.hourOfDay === hour,
    );
    if (existing) {
      existing.occurrences += 1;
      existing.confidence = Math.min(0.99, existing.confidence + 0.05);
      existing.lastSeenAt = Date.now();
      if (!existing.dayOfWeek.includes(day)) {
        existing.dayOfWeek.push(day);
      }
    } else {
      this.profile.routines.push({
        id: createId('routine'),
        label,
        hourOfDay: hour,
        dayOfWeek: [day],
        confidence: 0.4,
        lastSeenAt: Date.now(),
        occurrences: 1,
      });
    }
    this.profile.routines = this.profile.routines.slice(0, 40);
  }

  private upsertPattern(
    type: LearnedPattern['type'],
    label: string,
    metadata: Record<string, unknown>,
    delta: number,
  ): void {
    const existing = this.profile.patterns.find(p => p.label === label);
    if (existing) {
      existing.strength = Math.min(1, existing.strength + delta);
      existing.lastSeenAt = Date.now();
    } else {
      this.profile.patterns.push({
        id: createId('pattern'),
        type,
        label,
        metadata,
        strength: delta,
        firstSeenAt: Date.now(),
        lastSeenAt: Date.now(),
      });
    }
    this.profile.patterns = this.profile.patterns
      .sort((a, b) => b.strength - a.strength)
      .slice(0, 60);
  }

  private bumpProductiveHour(hour: number): void {
    const counts = new Map<number, number>();
    this.profile.productiveHours.forEach(h => {
      counts.set(h, (counts.get(h) ?? 0) + 1);
    });
    counts.set(hour, (counts.get(hour) ?? 0) + 1);
    this.profile.productiveHours = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([h]) => h);
  }

  private async persist(): Promise<void> {
    this.profile.updatedAt = Date.now();
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.profile));
  }
}

export const adaptiveLearningEngine = new AdaptiveLearningEngine();
