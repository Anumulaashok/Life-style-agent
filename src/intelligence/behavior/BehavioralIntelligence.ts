import AsyncStorage from '@react-native-async-storage/async-storage';

import { createId } from '../../ai/utils/id';
import type { DailyInsight, TimelineEvent } from '../../context/types';
import type {
  BehavioralInsight,
  BurnoutIndicator,
  ConsistencyPattern,
  DistractionTrigger,
  PerformanceSummary,
  ProductivityTrend,
  WeeklyReport,
  WorkLifeBalance,
} from './types';

const REPORTS_KEY = '@lifepilot/weekly_reports_v1';
const INSIGHTS_KEY = '@lifepilot/behavioral_insights_v1';

export class BehavioralIntelligence {
  private insights: BehavioralInsight[] = [];
  private weeklyReports: WeeklyReport[] = [];

  async hydrate(): Promise<void> {
    try {
      const [insightsRaw, reportsRaw] = await Promise.all([
        AsyncStorage.getItem(INSIGHTS_KEY),
        AsyncStorage.getItem(REPORTS_KEY),
      ]);
      if (insightsRaw) this.insights = JSON.parse(insightsRaw);
      if (reportsRaw) this.weeklyReports = JSON.parse(reportsRaw);
    } catch {
      // ignore
    }
  }

  getInsights(): BehavioralInsight[] {
    return [...this.insights].sort((a, b) => b.timestamp - a.timestamp);
  }

  getWeeklyReports(): WeeklyReport[] {
    return [...this.weeklyReports].sort((a, b) => b.generatedAt - a.generatedAt);
  }

  analyzeTrends(dailyInsights: DailyInsight[]): ProductivityTrend {
    const focusScores = dailyInsights.map(d => d.focusScore).slice(0, 7);
    const workMinutes = dailyInsights.map(d => d.workMinutes).slice(0, 7);
    const distractionMinutes = dailyInsights.map(d => d.distractionMinutes).slice(0, 7);

    let trend: ProductivityTrend['trend'] = 'stable';
    if (focusScores.length >= 2) {
      const recent = focusScores.slice(0, 3);
      const older = focusScores.slice(3, 6);
      const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
      const olderAvg =
        older.length > 0 ? older.reduce((a, b) => a + b, 0) / older.length : recentAvg;
      if (recentAvg > olderAvg + 8) trend = 'improving';
      else if (recentAvg < olderAvg - 8) trend = 'declining';
    }

    return {
      period: focusScores.length >= 5 ? 'weekly' : 'daily',
      focusScores,
      workMinutes,
      distractionMinutes,
      trend,
    };
  }

  detectBurnout(
    dailyInsights: DailyInsight[],
    timeline: TimelineEvent[],
  ): BurnoutIndicator {
    const signals: string[] = [];
    const recent = dailyInsights.slice(0, 3);

    const avgFocus =
      recent.length > 0
        ? recent.reduce((s, d) => s + d.focusScore, 0) / recent.length
        : 70;
    const avgDistraction =
      recent.length > 0
        ? recent.reduce((s, d) => s + d.distractionMinutes, 0) / recent.length
        : 0;

    if (avgFocus < 45) signals.push('Sustained low focus scores');
    if (avgDistraction > 120) signals.push('High distraction time (>2h/day)');
    const longSessions = timeline.filter(e => {
      const detail = e.detail ?? '';
      return detail.includes('overwhelmed') || detail.includes('distracted');
    });
    if (longSessions.length > 4) {
      signals.push('Multiple marathon sessions detected');
    }

    const lateNight = timeline.filter(e => {
      const h = new Date(e.timestamp).getHours();
      return h >= 22 || h < 6;
    });
    if (lateNight.length > 2) signals.push('Late-night device usage pattern');

    let level: BurnoutIndicator['level'] = 'none';
    if (signals.length >= 3) level = 'critical';
    else if (signals.length === 2) level = 'elevated';
    else if (signals.length === 1) level = 'watch';

    return {
      level,
      signals,
      recommendation:
        level === 'critical'
          ? 'Take a recovery block today. Defer non-urgent tasks.'
          : level === 'elevated'
            ? 'Schedule a walk break and cap social apps at 30m.'
            : level === 'watch'
              ? 'Monitor energy — consider earlier wind-down tonight.'
              : 'Energy looks sustainable. Keep current rhythm.',
    };
  }

  findDistractionTriggers(timeline: TimelineEvent[]): DistractionTrigger[] {
    const distractionEvents = timeline.filter(
      e => e.category === 'distraction' || (e.detail ?? '').includes('distract'),
    );

    const byCategory = new Map<string, { count: number; totalMs: number }>();
    for (const e of distractionEvents) {
      const cat = e.category ?? 'unknown';
      const prev = byCategory.get(cat) ?? { count: 0, totalMs: 0 };
      byCategory.set(cat, {
        count: prev.count + 1,
        totalMs: prev.totalMs + 300_000,
      });
    }

    return [...byCategory.entries()]
      .map(([appCategory, data]) => ({
        appCategory,
        frequency: data.count,
        avgSessionMinutes: Math.round(data.totalMs / data.count / 60_000) || 5,
        suggestion: `Limit ${appCategory} to 2×15m blocks today`,
      }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 5);
  }

  assessWorkLifeBalance(
    workMinutes: number,
    distractionMinutes: number,
    healthEvents: number,
  ): WorkLifeBalance {
    const total = workMinutes + distractionMinutes + healthEvents * 30 || 1;
    const workRatio = workMinutes / total;
    const healthRatio = (healthEvents * 30) / total;
    const personalRatio = Math.max(0, 1 - workRatio - healthRatio);

    const score = Math.round(
      Math.min(100, workRatio * 50 + healthRatio * 80 + personalRatio * 60),
    );

    return {
      score,
      workRatio: Math.round(workRatio * 100) / 100,
      healthRatio: Math.round(healthRatio * 100) / 100,
      personalRatio: Math.round(personalRatio * 100) / 100,
      insight:
        workRatio > 0.75
          ? 'Work-heavy day — protect personal time tonight'
          : healthRatio < 0.1
            ? 'Add a movement or mindfulness block'
            : 'Healthy balance between work and recovery',
    };
  }

  detectConsistency(dailyInsights: DailyInsight[]): ConsistencyPattern[] {
    const patterns: ConsistencyPattern[] = [];

    const focusAbove60 = dailyInsights.filter(d => d.focusScore >= 60).length;
    patterns.push({
      metric: 'Focus days (60+)',
      streakDays: focusAbove60,
      consistencyScore: Math.min(100, focusAbove60 * 14),
      note:
        focusAbove60 >= 5
          ? 'Strong focus consistency this week'
          : 'Build a 3-day focus streak',
    });

    const lowDistraction = dailyInsights.filter(d => d.distractionMinutes < 90).length;
    patterns.push({
      metric: 'Low-distraction days',
      streakDays: lowDistraction,
      consistencyScore: Math.min(100, lowDistraction * 12),
      note:
        lowDistraction >= 4
          ? 'Distraction control is improving'
          : 'Try app limits during focus windows',
    });

    return patterns;
  }

  generateWeeklyReport(
    dailyInsights: DailyInsight[],
    timeline: TimelineEvent[],
    tasksCompleted: number,
    tasksTotal: number,
  ): WeeklyReport {
    const now = new Date();
    const weekEnd = now.toISOString().slice(0, 10);
    const weekStartDate = new Date(now);
    weekStartDate.setDate(weekStartDate.getDate() - 6);
    const weekStart = weekStartDate.toISOString().slice(0, 10);

    const weekData = dailyInsights.filter(d => d.date >= weekStart);
    const avgFocusScore =
      weekData.length > 0
        ? Math.round(weekData.reduce((s, d) => s + d.focusScore, 0) / weekData.length)
        : 0;
    const totalWorkMinutes = weekData.reduce((s, d) => s + d.workMinutes, 0);
    const totalDistractionMinutes = weekData.reduce(
      (s, d) => s + d.distractionMinutes,
      0,
    );

    const topDistractions = this.findDistractionTriggers(timeline);
    const burnout = this.detectBurnout(weekData, timeline);
    const balance = this.assessWorkLifeBalance(
      totalWorkMinutes,
      totalDistractionMinutes,
      timeline.filter(e => e.category === 'health').length,
    );

    const highlights: string[] = [];
    const improvements: string[] = [];

    if (avgFocusScore >= 70) highlights.push(`Strong avg focus: ${avgFocusScore}/100`);
    if (tasksCompleted >= 5) highlights.push(`Completed ${tasksCompleted} tasks`);
    if (balance.score >= 70) highlights.push('Healthy work-life balance');

    if (avgFocusScore < 50) improvements.push('Protect 2h morning deep work blocks');
    if (totalDistractionMinutes > 600)
      improvements.push('Reduce distraction apps by 30%');
    if (burnout.level !== 'none') improvements.push(burnout.recommendation);

    const report: WeeklyReport = {
      id: createId('week'),
      weekStart,
      weekEnd,
      avgFocusScore,
      totalWorkMinutes,
      totalDistractionMinutes,
      topDistractions,
      burnout,
      balance,
      highlights,
      improvements,
      generatedAt: Date.now(),
    };

    this.weeklyReports = [report, ...this.weeklyReports].slice(0, 12);
    void AsyncStorage.setItem(REPORTS_KEY, JSON.stringify(this.weeklyReports));
    return report;
  }

  addInsight(
    category: BehavioralInsight['category'],
    title: string,
    body: string,
    severity: BehavioralInsight['severity'] = 'info',
  ): BehavioralInsight {
    const insight: BehavioralInsight = {
      id: createId('binsight'),
      category,
      title,
      body,
      severity,
      timestamp: Date.now(),
    };
    this.insights = [insight, ...this.insights].slice(0, 50);
    void AsyncStorage.setItem(INSIGHTS_KEY, JSON.stringify(this.insights));
    return insight;
  }

  buildPerformanceSummary(
    focusScore: number,
    tasksCompleted: number,
    tasksTotal: number,
    automationRuns: number,
    agentActions: number,
  ): PerformanceSummary {
    const completionRate = tasksTotal > 0 ? tasksCompleted / tasksTotal : 0;
    const composite = focusScore * 0.4 + completionRate * 100 * 0.4 + Math.min(automationRuns * 5, 20);

    let grade: PerformanceSummary['grade'] = 'C';
    if (composite >= 85) grade = 'A';
    else if (composite >= 70) grade = 'B';
    else if (composite >= 50) grade = 'C';
    else grade = 'D';

    return {
      period: 'Today',
      focusScore,
      tasksCompleted,
      tasksTotal,
      automationRuns,
      agentActions,
      grade,
      narrative:
        grade === 'A'
          ? 'Elite execution day. Momentum is real.'
          : grade === 'B'
            ? 'Solid progress — one more focus sprint closes strong.'
            : 'Room to improve — start with your highest-priority block.',
    };
  }

  runFullAnalysis(
    dailyInsights: DailyInsight[],
    timeline: TimelineEvent[],
    tasksCompleted: number,
    tasksTotal: number,
  ): {
    trend: ProductivityTrend;
    burnout: BurnoutIndicator;
    triggers: DistractionTrigger[];
    balance: WorkLifeBalance;
    consistency: ConsistencyPattern[];
    performance: PerformanceSummary;
  } {
    const latest = dailyInsights[0];
    const trend = this.analyzeTrends(dailyInsights);
    const burnout = this.detectBurnout(dailyInsights, timeline);
    const triggers = this.findDistractionTriggers(timeline);
    const balance = this.assessWorkLifeBalance(
      latest?.workMinutes ?? 0,
      latest?.distractionMinutes ?? 0,
      timeline.filter(e => e.category === 'health').length,
    );
    const consistency = this.detectConsistency(dailyInsights);
    const performance = this.buildPerformanceSummary(
      latest?.focusScore ?? 0,
      tasksCompleted,
      tasksTotal,
      0,
      0,
    );

    if (burnout.level === 'elevated' || burnout.level === 'critical') {
      this.addInsight(
        'wellness',
        'Burnout signal detected',
        burnout.recommendation,
        'warning',
      );
    }

    return { trend, burnout, triggers, balance, consistency, performance };
  }
}

export const behavioralIntelligence = new BehavioralIntelligence();
