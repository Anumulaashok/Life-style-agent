import { create } from 'zustand';

import { lifeOSEngine } from '../lifeos/LifeOSEngine';
import type { LifeOSState } from '../lifeos/LifeOSEngine';
import type { DailyPlan } from '../planning/types';
import type { AutomationSuggestion } from '../intelligence/suggestions/AutomationSuggestionEngine';
import type { PersonalityMode } from '../intelligence/emotional/types';
import type { WeeklyReport } from '../intelligence/behavior/types';
import {
  emotionalIntelligence,
  MODE_TONE_MAP,
} from '../intelligence/emotional/EmotionalIntelligenceLayer';
import { personalityEngine } from '../ai/personality/PersonalityEngine';
import { planningEngine } from '../planning/AutonomousPlanningEngine';
import { useTaskStore } from './taskStore';
import { useContextStore } from './contextStore';
import { useAgentStore } from './agentStore';

interface LifeOSStoreState extends LifeOSState {
  isLoading: boolean;
  lastRefreshedAt: number;

  hydrate: () => Promise<void>;
  refresh: () => Promise<void>;
  generatePlan: () => DailyPlan | null;
  setPersonalityMode: (mode: PersonalityMode) => Promise<void>;
  loadSuggestions: () => Promise<void>;
  generateWeeklyReport: () => Promise<WeeklyReport>;
}

export const useLifeOSStore = create<LifeOSStoreState>((set, get) => ({
  plan: null,
  suggestions: [],
  weeklyReport: null,
  insights: [],
  performance: null,
  personalityMode: 'motivational',
  hybridRoute: null,
  isLoading: false,
  lastRefreshedAt: 0,

  hydrate: async () => {
    set({ isLoading: true });
    await lifeOSEngine.initialize();
    const state = await lifeOSEngine.getState();
    const mode = emotionalIntelligence.getMode();
    personalityEngine.setTone(MODE_TONE_MAP[mode]);
    set({
      ...state,
      personalityMode: mode,
      isLoading: false,
      lastRefreshedAt: Date.now(),
    });
  },

  refresh: async () => {
    const tasks = useTaskStore.getState().getActiveTasks();
    lifeOSEngine.refreshPlanIfNeeded(tasks);
    const state = await lifeOSEngine.getState();
    set({
      ...state,
      plan: planningEngine.getCurrentPlan(),
      lastRefreshedAt: Date.now(),
    });
    await get().loadSuggestions();
  },

  generatePlan: () => {
    const tasks = useTaskStore.getState().tasks;
    const plan = lifeOSEngine.refreshPlanIfNeeded(tasks);
    if (plan) set({ plan });
    return plan;
  },

  setPersonalityMode: async mode => {
    await lifeOSEngine.setPersonalityMode(mode);
    personalityEngine.setTone(MODE_TONE_MAP[mode]);
    set({ personalityMode: mode });
  },

  loadSuggestions: async () => {
    const analysis = useContextStore.getState().analysis;
    const workflows = useAgentStore.getState().workflowRuns.map(w => w.workflowId);
    const suggestions = await lifeOSEngine.getAutomationSuggestions(
      analysis?.focusScore ?? 50,
      analysis?.dailyInsight.distractionMinutes ?? 0,
      workflows,
    );
    set({ suggestions });
  },

  generateWeeklyReport: async () => {
    const tasks = useTaskStore.getState().tasks;
    const completed = tasks.filter(t => t.completed).length;
    const report = await lifeOSEngine.generateWeeklyReport(completed, tasks.length);
    set({ weeklyReport: report });
    return report;
  },
}));
