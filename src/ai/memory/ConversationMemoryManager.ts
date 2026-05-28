import type { AIMessage } from '../../services/ai/types';
import type { ChatMessage } from '../types';
import { createId } from '../utils/id';
import { memoryStore } from './MemoryStore';
import type { MemorySnapshot, UserGoal, UserPreferences } from './types';

const MAX_SHORT_TERM = 24;

class ConversationMemoryManager {
  private messages: ChatMessage[] = [];
  private snapshot: MemorySnapshot | null = null;
  private hydrated = false;

  async hydrate(): Promise<void> {
    if (this.hydrated) {
      return;
    }

    const [messages, snapshot] = await Promise.all([
      memoryStore.loadMessages(),
      memoryStore.loadSnapshot(),
    ]);

    this.messages = messages;
    this.snapshot = snapshot;
    this.hydrated = true;
  }

  getMessages(): ChatMessage[] {
    return [...this.messages];
  }

  getShortTermWindow(): ChatMessage[] {
    return this.messages.slice(-MAX_SHORT_TERM);
  }

  toAIMessages(): AIMessage[] {
    return this.getShortTermWindow().map(m => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    }));
  }

  async append(message: ChatMessage): Promise<void> {
    this.messages.push(message);
    await memoryStore.saveMessages(this.messages);
  }

  async replaceMessages(messages: ChatMessage[]): Promise<void> {
    this.messages = messages;
    await memoryStore.saveMessages(messages);
  }

  async updateMessage(id: string, patch: Partial<ChatMessage>): Promise<void> {
    this.messages = this.messages.map(m =>
      m.id === id ? { ...m, ...patch } : m,
    );
    await memoryStore.saveMessages(this.messages);
  }

  getContextString(): string {
    const goals =
      this.snapshot?.goals
        ?.filter(g => g.status === 'active')
        .map(g => g.title)
        .join(', ') || 'none set';

    const prefs = this.snapshot?.preferences;
    const productivity = this.snapshot?.productivity;

    return [
      `Active goals: ${goals}`,
      `Preferred tone: ${prefs?.preferredTone ?? 'balanced'}`,
      productivity?.bestWorkHours
        ? `Best work hours: ${productivity.bestWorkHours}`
        : '',
      productivity?.commonDistractions?.length
        ? `Watch for: ${productivity.commonDistractions.join(', ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  async addGoal(goal: Omit<UserGoal, 'id' | 'createdAt'>): Promise<UserGoal> {
    await this.ensureSnapshot();
    const entry: UserGoal = {
      ...goal,
      id: createId('goal'),
      createdAt: Date.now(),
    };
    this.snapshot!.goals.push(entry);
    await memoryStore.saveSnapshot(this.snapshot!);
    return entry;
  }

  async updatePreferences(prefs: Partial<UserPreferences>): Promise<void> {
    await this.ensureSnapshot();
    this.snapshot!.preferences = {
      ...this.snapshot!.preferences,
      ...prefs,
    };
    await memoryStore.savePreferences(this.snapshot!.preferences);
    await memoryStore.saveSnapshot(this.snapshot!);
  }

  getPreferences(): UserPreferences {
    return (
      this.snapshot?.preferences ?? {
        preferredTone: 'balanced',
      }
    );
  }

  private async ensureSnapshot(): Promise<void> {
    if (!this.snapshot) {
      this.snapshot = await memoryStore.loadSnapshot();
    }
  }
}

export const conversationMemory = new ConversationMemoryManager();
