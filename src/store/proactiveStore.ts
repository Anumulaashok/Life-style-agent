import { create } from 'zustand';

import type { ProactiveSuggestion } from '../context/types';

interface ProactiveState {
  activeCard: ProactiveSuggestion | null;
  dismissedIds: string[];
  bubblePulse: 'idle' | 'alert' | 'thinking';

  showCard: (suggestion: ProactiveSuggestion) => void;
  dismissCard: () => void;
  dismissSuggestion: (id: string) => void;
  setBubblePulse: (pulse: 'idle' | 'alert' | 'thinking') => void;
  shouldShow: (suggestion: ProactiveSuggestion) => boolean;
}

export const useProactiveStore = create<ProactiveState>((set, get) => ({
  activeCard: null,
  dismissedIds: [],
  bubblePulse: 'idle',

  showCard: suggestion => {
    if (!get().shouldShow(suggestion)) {
      return;
    }
    set({ activeCard: suggestion, bubblePulse: 'alert' });
  },

  dismissCard: () => {
    const card = get().activeCard;
    if (card) {
      set(state => ({
        activeCard: null,
        dismissedIds: [...state.dismissedIds, card.id],
        bubblePulse: 'idle',
      }));
    } else {
      set({ bubblePulse: 'idle' });
    }
  },

  dismissSuggestion: id =>
    set(state => ({
      dismissedIds: [...state.dismissedIds, id],
      activeCard: state.activeCard?.id === id ? null : state.activeCard,
      bubblePulse: 'idle',
    })),

  setBubblePulse: bubblePulse => set({ bubblePulse }),

  shouldShow: suggestion => {
    if (get().dismissedIds.includes(suggestion.id)) {
      return false;
    }
    if (Date.now() > suggestion.expiresAt) {
      return false;
    }
    return true;
  },
}));
