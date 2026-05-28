import { Platform } from 'react-native';

import { contextBridge } from '../services/contextBridge';
import { FocusPatternAnalyzer } from './analyzers/FocusPatternAnalyzer';
import { NotificationAnalyzer } from './analyzers/NotificationAnalyzer';
import { ProductivityAnalyzer } from './analyzers/ProductivityAnalyzer';
import { ForegroundAppDetector } from './detectors/ForegroundAppDetector';
import { AppClassifier } from './classifiers/AppClassifier';
import { contextMemoryStore } from './memory/ContextMemoryStore';
import { proactiveEngine } from './recommendations/ProactiveEngine';
import type {
  ContextSnapshot,
  DailyInsight,
  ProactiveSuggestion,
  TimelineEvent,
} from './types';
import { createId } from '../ai/utils/id';

type ContextListener = (payload: {
  snapshot: ContextSnapshot;
  suggestions: ProactiveSuggestion[];
  analysis: ReturnType<typeof ProductivityAnalyzer.analyze>;
}) => void;

class ContextEngine {
  private snapshot: ContextSnapshot | null = null;
  private listeners = new Set<ContextListener>();
  private unsubscribeNative: (() => void) | null = null;
  private running = false;

  async start(): Promise<void> {
    if (this.running || Platform.OS !== 'android') {
      return;
    }

    this.running = true;
    await contextBridge.startMonitoring();
    const initial = await contextBridge.getCurrentContext();
    if (initial) {
      await this.processSnapshot(initial);
    }

    this.unsubscribeNative = contextBridge.subscribe(snapshot => {
      void this.processSnapshot(snapshot);
    });
  }

  async stop(): Promise<void> {
    this.running = false;
    this.unsubscribeNative?.();
    this.unsubscribeNative = null;
    await contextBridge.stopMonitoring();
  }

  subscribe(listener: ContextListener): () => void {
    this.listeners.add(listener);
    if (this.snapshot) {
      this.emit(this.snapshot, []);
    }
    return () => this.listeners.delete(listener);
  }

  getSnapshot(): ContextSnapshot | null {
    return this.snapshot;
  }

  async refresh(): Promise<ContextSnapshot | null> {
    const snap = await contextBridge.getCurrentContext();
    if (snap) {
      await this.processSnapshot(snap);
    }
    return snap;
  }

  private async processSnapshot(raw: ContextSnapshot): Promise<void> {
    const snapshot = this.normalize(raw);
    this.snapshot = snapshot;

    const analysis = ProductivityAnalyzer.analyze(snapshot);
    const suggestions = proactiveEngine.evaluate(snapshot);

    let profile = await contextMemoryStore.loadProfile();
    profile = FocusPatternAnalyzer.updateMemoryProfile(profile, snapshot);
    await contextMemoryStore.saveProfile(profile);

    if (analysis.dailyInsight.date && analysis.dailyInsight.focusScore != null) {
      const insight: DailyInsight = {
        id: createId('insight'),
        date: analysis.dailyInsight.date,
        focusScore: analysis.dailyInsight.focusScore,
        distractionMinutes: analysis.dailyInsight.distractionMinutes ?? 0,
        workMinutes: analysis.dailyInsight.workMinutes ?? 0,
        topDistraction: analysis.dailyInsight.topDistraction,
        summary: analysis.dailyInsight.summary ?? '',
        productiveHours: profile.productiveHours.map(h => `${h}:00`),
      };
      await contextMemoryStore.saveInsight(insight);
    }

    if (snapshot.foregroundApp) {
      await contextMemoryStore.appendTimeline({
        id: createId('timeline'),
        timestamp: Date.now(),
        label: snapshot.foregroundApp.appName,
        category: snapshot.foregroundApp.category,
        detail: analysis.state,
      });
    }

    this.emit(snapshot, suggestions, analysis);
  }

  private normalize(raw: ContextSnapshot): ContextSnapshot {
    const fg = raw.foregroundApp
      ? AppClassifier.enrichForeground(raw.foregroundApp)
      : undefined;

    return {
      ...raw,
      foregroundApp: fg,
      usageToday: (raw.usageToday ?? []).map(u => ({
        ...u,
        category: AppClassifier.classify(u.packageName, u.category),
      })),
      recentNotifications: raw.recentNotifications ?? [],
      activityType: raw.activityType ?? 'unknown',
    };
  }

  private emit(
    snapshot: ContextSnapshot,
    suggestions: ProactiveSuggestion[],
    analysis?: ReturnType<typeof ProductivityAnalyzer.analyze>,
  ): void {
    const resolvedAnalysis =
      analysis ?? ProductivityAnalyzer.analyze(snapshot);

    this.listeners.forEach(listener =>
      listener({
        snapshot,
        suggestions,
        analysis: resolvedAnalysis,
      }),
    );
  }

  getNotificationDigest() {
    return NotificationAnalyzer.analyze(
      this.snapshot?.recentNotifications ?? [],
    );
  }

  getWorkDistractionRatio() {
    if (!this.snapshot) {
      return { workMs: 0, distractionMs: 0 };
    }
    return ForegroundAppDetector.getWorkVsDistractionRatio(this.snapshot);
  }
}

export const contextEngine = new ContextEngine();
