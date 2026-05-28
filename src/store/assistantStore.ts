import { create } from 'zustand';

import { agentOrchestrator } from '../agents/orchestrator/AgentOrchestrator';
import { agentManager } from '../ai/core/AgentManager';
import { conversationMemory } from '../ai/memory/ConversationMemoryManager';
import { personalityEngine } from '../ai/personality/PersonalityEngine';
import { QUICK_ACTIONS, type QuickActionId } from '../ai/prompts/quickActions';
import { runQuickAction } from '../ai/workflows/quickActionWorkflows';
import { taskIntelligence } from '../ai/workflows/TaskIntelligenceEngine';
import {
  createAssistantMessage,
  createUserMessage,
} from '../ai/utils/id';
import type { ChatMessage } from '../ai/types';
import { isGeminiConfigured } from '../config/env';
import { actionMemoryEngine } from '../memory/actionMemory/ActionMemoryEngine';
import { Position } from '../utils/snapToEdge';
import { EDGE_MARGIN, SCREEN_HEIGHT } from '../utils/dimensions';
import { useTaskStore } from './taskStore';

export type AssistantPanelState = 'minimized' | 'expanded';
export type AssistantStatus = 'idle' | 'listening' | 'thinking' | 'streaming';

interface AssistantState {
  panelState: AssistantPanelState;
  status: AssistantStatus;
  position: Position;
  personalityBanner: string;
  messages: ChatMessage[];
  quickActionsVisible: boolean;
  inputDraft: string;
  streamingMessageId: string | null;
  error: string | null;
  isHydrated: boolean;

  setPosition: (position: Position) => void;
  setPanelState: (state: AssistantPanelState) => void;
  togglePanel: () => void;
  minimizePanel: () => void;
  expandPanel: () => void;
  setStatus: (status: AssistantStatus) => void;
  setQuickActionsVisible: (visible: boolean) => void;
  setInputDraft: (draft: string) => void;
  refreshPersonalityBanner: () => void;
  hydrate: () => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  runQuickActionById: (id: QuickActionId) => Promise<void>;
  parseTasksFromMessage: (content: string) => Promise<void>;
  appendStreamingToken: (messageId: string, token: string) => void;
  finalizeStreamingMessage: (messageId: string, content: string) => void;
  addSystemWelcome: () => void;
}

const defaultY = SCREEN_HEIGHT * 0.62;

const FALLBACK_REPLY =
  'I am in offline demo mode. Add GEMINI_API_KEY to .env for full AI power.';

async function persistChat(messages: ChatMessage[]) {
  await conversationMemory.replaceMessages(messages);
}

export const useAssistantStore = create<AssistantState>((set, get) => ({
  panelState: 'minimized',
  status: 'idle',
  position: { x: EDGE_MARGIN, y: defaultY },
  personalityBanner: personalityEngine.getBannerMessage(),
  messages: [],
  quickActionsVisible: false,
  inputDraft: '',
  streamingMessageId: null,
  error: null,
  isHydrated: false,

  setPosition: position => set({ position }),

  setPanelState: panelState => set({ panelState, quickActionsVisible: false }),

  togglePanel: () => {
    const next =
      get().panelState === 'expanded' ? 'minimized' : 'expanded';
    set({ panelState: next, quickActionsVisible: false });
  },

  minimizePanel: () =>
    set({ panelState: 'minimized', quickActionsVisible: false }),

  expandPanel: () =>
    set({ panelState: 'expanded', quickActionsVisible: false }),

  setStatus: status => set({ status }),

  setQuickActionsVisible: quickActionsVisible => set({ quickActionsVisible }),

  setInputDraft: inputDraft => set({ inputDraft }),

  refreshPersonalityBanner: () =>
    set({ personalityBanner: personalityEngine.getBannerMessage() }),

  hydrate: async () => {
    if (get().isHydrated) {
      return;
    }
    await conversationMemory.hydrate();
    const messages = conversationMemory.getMessages();
    set({ messages, isHydrated: true });
  },

  appendStreamingToken: (messageId, token) => {
    set(state => ({
      messages: state.messages.map(m =>
        m.id === messageId ? { ...m, content: m.content + token } : m,
      ),
    }));
  },

  finalizeStreamingMessage: (messageId, content) => {
    const enhanced = personalityEngine.enhanceResponse(content);
    set(state => ({
      messages: state.messages.map(m =>
        m.id === messageId
          ? { ...m, content: enhanced, isStreaming: false }
          : m,
      ),
      streamingMessageId: null,
      status: 'idle',
    }));
    void persistChat(get().messages);
  },

  sendMessage: async content => {
    const trimmed = content.trim();
    if (!trimmed) {
      return;
    }

    const userMessage = createUserMessage(trimmed);
    const assistantPlaceholder = createAssistantMessage('', true);
    actionMemoryEngine.capture('chat_user', trimmed.slice(0, 160));

    set(state => ({
      messages: [...state.messages, userMessage, assistantPlaceholder],
      inputDraft: '',
      status: 'streaming',
      panelState: 'expanded',
      streamingMessageId: assistantPlaceholder.id,
      error: null,
    }));

    try {
      const orchestration = await agentOrchestrator.handleUserIntent(trimmed);

      if (orchestration.reply && !orchestration.useGemini) {
        const reply = `${orchestration.reply}\n\n_${orchestration.routed.reason}_`;
        actionMemoryEngine.capture('chat_assistant', reply.slice(0, 160));
        get().finalizeStreamingMessage(assistantPlaceholder.id, reply);
        await persistChat(get().messages);
      } else if (!orchestration.useGemini) {
        get().finalizeStreamingMessage(
          assistantPlaceholder.id,
          'Action completed.',
        );
        await persistChat(get().messages);
      } else {
        const historyForAgent = get()
          .messages.filter(m => m.id !== assistantPlaceholder.id && m.id !== userMessage.id && !m.isStreaming)
          .map(m => ({
            role: (m.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
            content: m.content,
          }))
          .filter((m, i) => !(i === 0 && m.role !== 'user'));

        const context = {
          conversationHistory: historyForAgent,
          memorySnapshot: [
            conversationMemory.getContextString(),
            actionMemoryEngine.buildContextForAI(),
          ]
            .filter(Boolean)
            .join('\n\n'),
        };

        await agentManager.runStream(
          { prompt: trimmed, context, stream: true },
          token => get().appendStreamingToken(assistantPlaceholder.id, token),
          'assistant',
        );

        const final = get().messages.find(m => m.id === assistantPlaceholder.id);
        const replyText = final?.content ?? '';
        if (replyText) {
          actionMemoryEngine.capture('chat_assistant', replyText.slice(0, 160));
        }
        get().finalizeStreamingMessage(
          assistantPlaceholder.id,
          replyText,
        );
        await persistChat(get().messages);
      }

      if (
        trimmed.toLowerCase().includes('task') ||
        trimmed.includes(',') ||
        trimmed.split(' ').length > 6
      ) {
        void get().parseTasksFromMessage(trimmed);
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message.split('\n')[0]
          : 'Something went wrong.';
      set(state => ({
        error: message,
        status: 'idle',
        streamingMessageId: null,
        messages: state.messages.map(m =>
          m.id === assistantPlaceholder.id
            ? {
                ...m,
                content: `⚠️ ${message}`,
                isStreaming: false,
                error: true,
              }
            : m,
        ),
      }));
    }
  },

  runQuickActionById: async id => {
    const action = QUICK_ACTIONS.find(a => a.id === id);
    if (!action) {
      return;
    }
    actionMemoryEngine.capture('quick_action', action.label, id);

    const assistantPlaceholder = createAssistantMessage('', true);
    set(state => ({
      messages: [...state.messages, assistantPlaceholder],
      status: 'streaming',
      panelState: 'expanded',
      streamingMessageId: assistantPlaceholder.id,
      error: null,
    }));

    try {
      await runQuickAction(id, token =>
        get().appendStreamingToken(assistantPlaceholder.id, token),
      );
      const final = get().messages.find(m => m.id === assistantPlaceholder.id);
      get().finalizeStreamingMessage(
        assistantPlaceholder.id,
        final?.content ?? '',
      );
      await persistChat(get().messages);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Quick action failed.';
      get().finalizeStreamingMessage(
        assistantPlaceholder.id,
        `⚠️ ${message}`,
      );
    }
  },

  parseTasksFromMessage: async content => {
    if (!isGeminiConfigured()) {
      return;
    }

    const taskStore = useTaskStore.getState();
    taskStore.setParsing(true);

    try {
      const parsed = await taskIntelligence.parseNaturalLanguage(
        content,
        taskStore.tasks,
      );
      taskStore.addTasks(
        parsed.tasks.map(t => ({
          title: t.title,
          category: t.category,
          priority: t.priority,
          estimatedMinutes: t.estimatedMinutes,
          suggestedOrder: t.suggestedOrder,
          deadlineHint: t.deadlineHint,
        })),
      );
      taskStore.setProductivityMeta(
        parsed.productivityScore,
        parsed.focusRecommendation,
      );
    } finally {
      taskStore.setParsing(false);
    }
  },

  addSystemWelcome: () => {
    if (get().messages.length > 0) {
      return;
    }
    const welcome = createAssistantMessage(
      isGeminiConfigured()
        ? "Hey — I'm LifePilot, powered by Gemini. Your futuristic co-pilot for focus and flow. What's the mission?"
        : "Hey — I'm LifePilot. Add your GEMINI_API_KEY to unlock full AI. I can still help you plan locally.",
    );
    set({ messages: [welcome] });
  },
}));

export { QUICK_ACTIONS as quickActions };
