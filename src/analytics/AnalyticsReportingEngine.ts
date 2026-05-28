import AsyncStorage from '@react-native-async-storage/async-storage';

import { createId } from '../ai/utils/id';
import { adaptiveLearningEngine } from '../learning/AdaptiveLearningEngine';
import { behavioralIntelligence } from '../intelligence/behavior/BehavioralIntelligence';
import { useContextStore } from '../store/contextStore';
import { useTaskStore } from '../store/taskStore';

export interface WeeklyProductivityReport {
  id: string;
  weekStart: string;
  weekEnd: string;
  avgFocusScore: number;
  distractionAnalysis: string;
  focusTrend: 'up' | 'down' | 'stable';
  codingMinutesEstimate: number;
  tasksCompleted: number;
  tasksTotal: number;
  aiInsights: string[];
  heatmap: number[];
  generatedAt: number;
}

const REPORT_KEY = '@lifepilot/weekly-analytics';

export class AnalyticsReportingEngine {
  private reports: WeeklyProductivityReport[] = [];

  async hydrate(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(REPORT_KEY);
      if (raw) this.reports = JSON.parse(raw) as WeeklyProductivityReport[];
    } catch {
      // ignore
    }
  }

  async generateWeeklyReport(): Promise<WeeklyProductivityReport> {
    const tasks = useTaskStore.getState().tasks;
    const insights = useContextStore.getState().insights;
    const analysis = useContextStore.getState().analysis;
    const completed = tasks.filter(t => t.completed).length;
    const weekly = behavioralIntelligence.generateWeeklyReport(
      insights,
      [],
      completed,
      tasks.length,
    );

    const heatmap =
      insights.length >= 7
        ? insights.slice(0, 7).map(i => i.focusScore)
        : [45, 52, 60, 58, 62, 55, analysis?.focusScore ?? 50];
    const codingPatterns = adaptiveLearningEngine
      .getProfile()
      .patterns.filter(p => p.type === 'coding' || p.label.includes('coding'));

    const report: WeeklyProductivityReport = {
      id: createId('report'),
      weekStart: weekly.weekStart,
      weekEnd: weekly.weekEnd,
      avgFocusScore: weekly.avgFocusScore,
      distractionAnalysis: weekly.topDistractions
        .map(d => `${d.appCategory}: ${d.suggestion}`)
        .join(' · ') || 'Minimal distraction data this week.',
      focusTrend:
        weekly.avgFocusScore > 60 ? 'up' : weekly.avgFocusScore < 45 ? 'down' : 'stable',
      codingMinutesEstimate: codingPatterns.length * 45,
      tasksCompleted: completed,
      tasksTotal: tasks.length,
      aiInsights: [
        ...weekly.highlights,
        ...weekly.improvements.slice(0, 2),
        weekly.burnout.recommendation,
      ],
      heatmap,
      generatedAt: Date.now(),
    };

    this.reports = [report, ...this.reports].slice(0, 12);
    await AsyncStorage.setItem(REPORT_KEY, JSON.stringify(this.reports));
    return report;
  }

  getReports(): WeeklyProductivityReport[] {
    return [...this.reports];
  }

  getLatest(): WeeklyProductivityReport | null {
    return this.reports[0] ?? null;
  }
}

export const analyticsReportingEngine = new AnalyticsReportingEngine();
