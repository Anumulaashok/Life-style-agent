import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { agentOrchestrator } from '../agents/orchestrator/AgentOrchestrator';
import type { AgentAction } from '../agents/types';

const QUEUE_KEY = '@lifepilot/approval-queue';
const HISTORY_KEY = '@lifepilot/approval-history';

interface ApprovalState {
  queue: AgentAction[];
  history: AgentAction[];
  hydrated: boolean;

  hydrate: () => Promise<void>;
  enqueue: (action: AgentAction) => Promise<void>;
  approve: (id: string, editedPayload?: Record<string, unknown>) => Promise<void>;
  reject: (id: string) => Promise<void>;
  undoAction: (id: string) => Promise<void>;
  getPending: () => AgentAction[];
}

async function persistQueue(queue: AgentAction[]) {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

async function persistHistory(history: AgentAction[]) {
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export const useApprovalStore = create<ApprovalState>((set, get) => ({
  queue: [],
  history: [],
  hydrated: false,

  hydrate: async () => {
    try {
      const [rawQueue, rawHistory] = await Promise.all([
        AsyncStorage.getItem(QUEUE_KEY),
        AsyncStorage.getItem(HISTORY_KEY),
      ]);
      set({
        queue: rawQueue ? (JSON.parse(rawQueue) as AgentAction[]) : [],
        history: rawHistory ? (JSON.parse(rawHistory) as AgentAction[]) : [],
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  enqueue: async action => {
    if (action.status !== 'pending_approval') {
      set(state => {
        const history = [action, ...state.history].slice(0, 100);
        void persistHistory(history);
        return { history };
      });
      return;
    }
    set(state => {
      const queue = [action, ...state.queue];
      void persistQueue(queue);
      return { queue };
    });
  },

  approve: async (id, editedPayload) => {
    const item = get().queue.find(a => a.id === id);
    if (!item) return;

    const toRun = editedPayload
      ? { ...item, editedPayload, status: 'approved' as const }
      : { ...item, status: 'approved' as const };

    const result = await agentOrchestrator.approveAction(toRun);
    const resolved = { ...result, resolvedAt: Date.now() };

    set(state => {
      const history = [resolved, ...state.history].slice(0, 100);
      void persistHistory(history);
      return {
        queue: state.queue.filter(a => a.id !== id),
        history,
      };
    });
    await persistQueue(get().queue);
  },

  reject: async id => {
    const now = Date.now();
    set(state => {
      const rejected = state.queue.find(a => a.id === id);
      const queue = state.queue.filter(a => a.id !== id);
      void persistQueue(queue);
      if (!rejected) return { queue };
      const history = [
        { ...rejected, status: 'rejected' as const, resolvedAt: now },
        ...state.history,
      ].slice(0, 100);
      void persistHistory(history);
      return { queue, history };
    });
  },

  undoAction: async id => {
    const item = get().history.find(a => a.id === id);
    if (!item) return;

    if (item.status === 'rejected') {
      // re-enqueue as pending
      const requeued: AgentAction = {
        ...item,
        status: 'pending_approval',
        resolvedAt: undefined,
        result: undefined,
      };
      set(state => {
        const history = state.history.filter(a => a.id !== id);
        const queue = [requeued, ...state.queue];
        void persistQueue(queue);
        void persistHistory(history);
        return { queue, history };
      });
    } else if (item.status === 'executed' || item.status === 'failed') {
      // mark as undone in history — no reversible tool call available
      set(state => {
        const history = state.history.map(a =>
          a.id === id ? { ...a, status: 'undone' as const, resolvedAt: Date.now() } : a,
        );
        void persistHistory(history);
        return { history };
      });
    }
  },

  getPending: () => get().queue.filter(a => a.status === 'pending_approval'),
}));
