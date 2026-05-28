import { create } from 'zustand';

import { MEMORY_STORAGE_KEYS } from '../ai/memory/types';
import { createId } from '../ai/utils/id';
import { actionMemoryEngine } from '../memory/actionMemory/ActionMemoryEngine';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type TaskCategory =
  | 'work'
  | 'health'
  | 'personal'
  | 'learning'
  | 'other';

export type TaskPriority = 'high' | 'medium' | 'low';

export interface AITask {
  id: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  estimatedMinutes: number;
  suggestedOrder: number;
  deadlineHint: string | null;
  completed: boolean;
  aiGenerated: boolean;
  createdAt: number;
}

interface TaskState {
  tasks: AITask[];
  productivityScore: number;
  lastFocusRecommendation: string;
  isParsing: boolean;

  hydrate: () => Promise<void>;
  addTasks: (tasks: Omit<AITask, 'id' | 'createdAt' | 'completed' | 'aiGenerated'>[]) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
  setProductivityMeta: (score: number, recommendation: string) => void;
  setParsing: (parsing: boolean) => void;
  getActiveTasks: () => AITask[];
}

async function persistTasks(tasks: AITask[]) {
  await AsyncStorage.setItem(MEMORY_STORAGE_KEYS.tasks, JSON.stringify(tasks));
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  productivityScore: 0,
  lastFocusRecommendation: '',
  isParsing: false,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(MEMORY_STORAGE_KEYS.tasks);
      if (raw) {
        set({ tasks: JSON.parse(raw) });
      }
    } catch {
      // ignore
    }
  },

  addTasks: incoming => {
    const newTasks: AITask[] = incoming.map((t, index) => ({
      ...t,
      id: createId('task'),
      completed: false,
      aiGenerated: true,
      createdAt: Date.now(),
    }));

    set(state => {
      const tasks = [...state.tasks, ...newTasks].sort(
        (a, b) => a.suggestedOrder - b.suggestedOrder,
      );
      newTasks.forEach(t =>
        actionMemoryEngine.capture('task_create', t.title, t.category, {
          priority: t.priority,
        }),
      );
      void persistTasks(tasks);
      return { tasks };
    });
  },

  toggleTask: id => {
    set(state => {
      const tasks = state.tasks.map(t =>
        t.id === id ? { ...t, completed: !t.completed } : t,
      );
      const task = tasks.find(t => t.id === id);
      if (task) {
        actionMemoryEngine.capture(
          task.completed ? 'task_complete' : 'task_create',
          task.title,
          task.category,
        );
      }
      void persistTasks(tasks);
      return { tasks };
    });
  },

  removeTask: id => {
    set(state => {
      const removed = state.tasks.find(t => t.id === id);
      const tasks = state.tasks.filter(t => t.id !== id);
      if (removed) {
        actionMemoryEngine.capture('task_remove', removed.title, removed.category);
      }
      void persistTasks(tasks);
      return { tasks };
    });
  },

  setProductivityMeta: (productivityScore, lastFocusRecommendation) =>
    set({ productivityScore, lastFocusRecommendation }),

  setParsing: isParsing => set({ isParsing }),

  getActiveTasks: () => get().tasks.filter(t => !t.completed),
}));
