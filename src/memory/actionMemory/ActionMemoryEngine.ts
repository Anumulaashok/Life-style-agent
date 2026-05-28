import AsyncStorage from '@react-native-async-storage/async-storage';

import { createId } from '../../ai/utils/id';
import { smartMemoryGraph } from '../SmartMemoryGraph';
import { adaptiveLearningEngine } from '../../learning/AdaptiveLearningEngine';
import type { AppCategory } from '../../context/types';
import type {
  ActionKind,
  ActionMemorySnapshot,
  ActionMemoryStats,
  ActionMemorySummary,
  SuggestedAction,
  UserAction,
} from './types';

const STORAGE_KEY = '@lifepilot/action-memory-v1';
const MAX_EVENTS = 400;
const PERSIST_DEBOUNCE_MS = 1200;
const SUMMARY_TTL_MS = 8_000;

export class ActionMemoryEngine {
  private events: UserAction[] = [];
  private hydrated = false;
  private persistTimer: ReturnType<typeof setTimeout> | null = null;
  private graphTimer: ReturnType<typeof setTimeout> | null = null;
  private summaryCache: ActionMemorySummary | null = null;
  private suggestionsCache: SuggestedAction[] = [];
  private lastAppKey = '';
  private listeners = new Set<() => void>();

  async hydrate(): Promise<void> {
    if (this.hydrated) return;
    await adaptiveLearningEngine.hydrate();
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { events?: UserAction[] };
        if (Array.isArray(parsed.events)) {
          this.events = parsed.events.slice(0, MAX_EVENTS);
        }
      }
    } catch {
      // ignore
    }
    this.hydrated = true;
    this.recomputeSummary();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  capture(
    kind: ActionKind,
    label: string,
    detail?: string,
    metadata?: UserAction['metadata'],
  ): UserAction {
    const now = Date.now();
    const action: UserAction = {
      id: createId('act'),
      kind,
      label,
      detail,
      timestamp: now,
      metadata,
    };

    if (kind === 'app_switch' && this.lastAppKey === label) {
      const last = this.events[0];
      if (last?.kind === 'app_switch' && now - last.timestamp < 8_000) {
        return last;
      }
    }
    if (kind === 'app_switch') {
      this.lastAppKey = label;
      const category = metadata?.category as string | undefined;
      if (category) {
        adaptiveLearningEngine.recordAppSession(
          String(metadata?.packageName ?? label),
          category as AppCategory,
          Number(metadata?.durationMs ?? 60_000),
        );
      }
    }

    this.events = [action, ...this.events].slice(0, MAX_EVENTS);
    this.summaryCache = null;
    this.schedulePersist();
    this.scheduleGraphWrite(action);
    this.notify();
    return action;
  }

  getRecent(limit = 40): UserAction[] {
    return this.events.slice(0, limit);
  }

  getAllEvents(): UserAction[] {
    return [...this.events];
  }

  getStats(): ActionMemoryStats {
    const byKind: Partial<Record<ActionKind, number>> = {};
    for (const e of this.events) {
      byKind[e.kind] = (byKind[e.kind] ?? 0) + 1;
    }
    const timestamps = this.events.map(e => e.timestamp);
    return {
      total: this.events.length,
      maxCapacity: MAX_EVENTS,
      byKind,
      oldestAt: timestamps.length ? Math.min(...timestamps) : null,
      newestAt: timestamps.length ? Math.max(...timestamps) : null,
      storageKey: STORAGE_KEY,
    };
  }

  async clearAll(): Promise<void> {
    this.events = [];
    this.summaryCache = null;
    this.suggestionsCache = [];
    this.lastAppKey = '';
    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
      this.persistTimer = null;
    }
    await AsyncStorage.removeItem(STORAGE_KEY);
    this.notify();
  }

  getSnapshot(): ActionMemorySnapshot {
    return {
      summary: this.getSummary(),
      suggestions: this.getSuggestedActions(),
      recent: this.getRecent(12),
    };
  }

  getSummary(): ActionMemorySummary {
    if (
      this.summaryCache &&
      Date.now() - this.summaryCache.generatedAt < SUMMARY_TTL_MS
    ) {
      return this.summaryCache;
    }
    return this.recomputeSummary();
  }

  getSuggestedActions(): SuggestedAction[] {
    if (this.suggestionsCache.length > 0) {
      return this.suggestionsCache;
    }
    this.suggestionsCache = this.buildSuggestions();
    return this.suggestionsCache;
  }

  buildContextForAI(maxChars = 700): string {
    const s = this.getSummary();
    const recent = this.getRecent(6)
      .map(e => `${this.formatTime(e.timestamp)} ${e.label}`)
      .join(' · ');
    const suggestions = this.getSuggestedActions()
      .slice(0, 3)
      .map(a => a.title)
      .join(', ');
    const text = [
      `Activity memory (${s.eventCount} actions, last ${s.windowMinutes}m): ${s.headline}`,
      ...s.bullets.slice(0, 3).map(b => `• ${b}`),
      recent ? `Recent: ${recent}` : '',
      suggestions ? `Suggested next: ${suggestions}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    return text.length > maxChars ? `${text.slice(0, maxChars)}…` : text;
  }

  private recomputeSummary(): ActionMemorySummary {
    const now = Date.now();
    const windowMs = 45 * 60_000;
    const windowed = this.events.filter(e => now - e.timestamp <= windowMs);

    const counts = new Map<string, number>();
    for (const e of windowed) {
      counts.set(e.kind, (counts.get(e.kind) ?? 0) + 1);
    }

    const apps = windowed.filter(e => e.kind === 'app_switch');
    const topApp = this.mostFrequent(apps.map(a => a.label));
    const tasksDone = windowed.filter(e => e.kind === 'task_complete').length;
    const chats = windowed.filter(
      e => e.kind === 'chat_user' || e.kind === 'chat_assistant',
    ).length;
    const workflows = windowed.filter(e => e.kind === 'workflow').length;

    const bullets: string[] = [];
    if (topApp) bullets.push(`Most used: ${topApp}`);
    if (tasksDone > 0) bullets.push(`${tasksDone} tasks completed`);
    if (chats > 0) bullets.push(`${Math.ceil(chats / 2)} chat exchanges`);
    if (workflows > 0) bullets.push(`${workflows} automations triggered`);

    const headline =
      windowed.length === 0
        ? 'Watching for your first actions today'
        : topApp
          ? `Active on ${topApp} with ${windowed.length} tracked actions`
          : `${windowed.length} actions across your session`;

    this.summaryCache = {
      headline,
      bullets: bullets.slice(0, 4),
      eventCount: this.events.length,
      windowMinutes: Math.round(windowMs / 60_000),
      generatedAt: now,
    };
    this.suggestionsCache = this.buildSuggestions();
    return this.summaryCache;
  }

  private buildSuggestions(): SuggestedAction[] {
    const recent = this.events.slice(0, 80);
    const suggestions: SuggestedAction[] = [];
    const now = Date.now();

    const devSwitches = recent.filter(
      e =>
        e.kind === 'app_switch' &&
        (e.metadata?.category === 'development' ||
          /code|android|studio|cursor|vscode/i.test(e.label)),
    ).length;
    const distractionSwitches = recent.filter(
      e =>
        e.kind === 'app_switch' &&
        e.metadata?.category === 'distraction',
    ).length;
    const openTasks = recent.filter(e => e.kind === 'task_create').length;
    const doneTasks = recent.filter(e => e.kind === 'task_complete').length;
    const lastChat = recent.find(e => e.kind === 'chat_user');

    if (devSwitches >= 3) {
      suggestions.push({
        id: 'focus_sprint',
        title: 'Start 25m focus sprint',
        reason: 'You have been in dev apps frequently',
        prompt: 'Start a focus sprint for my current coding work',
        priority: 'high',
      });
    }

    if (distractionSwitches >= 2) {
      suggestions.push({
        id: 'focus_mode',
        title: 'Enable focus mode',
        reason: 'Distraction apps detected in your recent activity',
        prompt: 'Help me get back on track with focus mode',
        priority: 'high',
      });
    }

    if (openTasks > doneTasks && openTasks >= 2) {
      suggestions.push({
        id: 'plan_tasks',
        title: 'Reprioritize tasks',
        reason: 'You added tasks faster than you completed them',
        prompt: 'Reprioritize my open tasks for today',
        priority: 'medium',
      });
    }

    if (!lastChat || now - lastChat.timestamp > 20 * 60_000) {
      suggestions.push({
        id: 'daily_summary',
        title: 'Summarize my day so far',
        reason: 'Quick recap from captured activity',
        prompt: 'Summarize what I have been doing today and suggest next steps',
        priority: 'medium',
      });
    }

    if (suggestions.length === 0) {
      suggestions.push({
        id: 'plan_day',
        title: 'Plan the rest of my day',
        reason: 'Default proactive planning',
        prompt: 'Plan the rest of my day based on my recent activity',
        priority: 'low',
      });
    }

    return suggestions.slice(0, 5);
  }

  private mostFrequent(labels: string[]): string | null {
    if (labels.length === 0) return null;
    const map = new Map<string, number>();
    labels.forEach(l => map.set(l, (map.get(l) ?? 0) + 1));
    return [...map.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }

  private formatTime(ts: number): string {
    const d = new Date(ts);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  }

  private schedulePersist(): void {
    if (this.persistTimer) clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      void AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ events: this.events, savedAt: Date.now() }),
      );
    }, PERSIST_DEBOUNCE_MS);
  }

  private scheduleGraphWrite(action: UserAction): void {
    if (this.graphTimer) clearTimeout(this.graphTimer);
    this.graphTimer = setTimeout(() => {
      this.graphTimer = null;
      if (action.kind === 'app_switch') {
        smartMemoryGraph.rememberApp(
          String(action.metadata?.packageName ?? action.label),
          action.label,
        );
      } else if (action.kind === 'workflow') {
        smartMemoryGraph.rememberWorkflow(action.label, action.detail);
      } else if (action.kind === 'task_complete') {
        smartMemoryGraph.recordWorkflowRun(action.label, true);
      }
    }, 2000);
  }

  private notify(): void {
    this.listeners.forEach(l => l());
  }
}

export const actionMemoryEngine = new ActionMemoryEngine();
