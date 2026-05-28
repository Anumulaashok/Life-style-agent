import { create } from 'zustand';

import { actionMemoryEngine } from '../memory/actionMemory/ActionMemoryEngine';
import type { ActionMemorySnapshot } from '../memory/actionMemory/types';

interface ActionMemoryState {
  snapshot: ActionMemorySnapshot | null;
  hydrate: () => Promise<void>;
  refresh: () => void;
  capture: typeof actionMemoryEngine.capture;
  clearAll: () => Promise<void>;
}

export const useActionMemoryStore = create<ActionMemoryState>((set, get) => ({
  snapshot: null,

  hydrate: async () => {
    await actionMemoryEngine.hydrate();
    get().refresh();
  },

  refresh: () => {
    set({ snapshot: actionMemoryEngine.getSnapshot() });
  },

  capture: (kind, label, detail, metadata) => {
    const action = actionMemoryEngine.capture(kind, label, detail, metadata);
    get().refresh();
    return action;
  },

  clearAll: async () => {
    await actionMemoryEngine.clearAll();
    get().refresh();
  },
}));
