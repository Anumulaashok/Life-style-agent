import AsyncStorage from '@react-native-async-storage/async-storage';

import { aiService } from '../services/ai/AIService';
import type { IntegrationId, IntegrationStatus } from './types';

const CONNECTED_KEY = '@lifepilot/integrations-connected';

const INTEGRATIONS: IntegrationStatus[] = [
  { id: 'slack', name: 'Slack', icon: '💬', connected: false, capabilities: { summarize: true, draft: true, automate: true, notify: true } },
  { id: 'gmail', name: 'Gmail', icon: '📧', connected: false, capabilities: { summarize: true, draft: true, automate: false, notify: true } },
  { id: 'github', name: 'GitHub', icon: '🐙', connected: false, capabilities: { summarize: true, draft: false, automate: true, notify: true } },
  { id: 'jira', name: 'Jira', icon: '📋', connected: false, capabilities: { summarize: true, draft: false, automate: true, notify: true } },
  { id: 'notion', name: 'Notion', icon: '📝', connected: false, capabilities: { summarize: true, draft: true, automate: true, notify: false } },
  { id: 'google_calendar', name: 'Google Calendar', icon: '📅', connected: false, capabilities: { summarize: false, draft: false, automate: true, notify: true } },
  { id: 'chrome', name: 'Chrome', icon: '🌐', connected: false, capabilities: { summarize: true, draft: false, automate: true, notify: false } },
  { id: 'spotify', name: 'Spotify', icon: '🎵', connected: false, capabilities: { summarize: false, draft: false, automate: true, notify: false } },
  { id: 'trello', name: 'Trello', icon: '📌', connected: false, capabilities: { summarize: true, draft: false, automate: true, notify: true } },
];

export class IntegrationHub {
  private connected = new Set<IntegrationId>();

  async hydrate(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(CONNECTED_KEY);
      if (raw) (JSON.parse(raw) as IntegrationId[]).forEach(id => this.connected.add(id));
    } catch {
      // ignore
    }
  }

  list(): IntegrationStatus[] {
    return INTEGRATIONS.map(i => ({
      ...i,
      connected: this.connected.has(i.id),
      lastSyncAt: this.connected.has(i.id) ? Date.now() : undefined,
    }));
  }

  async connect(id: IntegrationId): Promise<void> {
    this.connected.add(id);
    await AsyncStorage.setItem(CONNECTED_KEY, JSON.stringify([...this.connected]));
  }

  async disconnect(id: IntegrationId): Promise<void> {
    this.connected.delete(id);
    await AsyncStorage.setItem(CONNECTED_KEY, JSON.stringify([...this.connected]));
  }

  async summarize(id: IntegrationId, context: string): Promise<string> {
    const result = await aiService.generate(
      [
        {
          role: 'system',
          content: `Summarize content from ${id} integration. Be concise and actionable.`,
        },
        { role: 'user', content: context.slice(0, 6000) },
      ],
      { temperature: 0.3, maxOutputTokens: 600 },
    );
    return result.text;
  }

  async draftAction(id: IntegrationId, intent: string): Promise<string> {
    const result = await aiService.generate(
      [
        {
          role: 'system',
          content: `Generate a ${id} action or message draft.`,
        },
        { role: 'user', content: intent },
      ],
      { temperature: 0.5, maxOutputTokens: 500 },
    );
    return result.text;
  }
}

export const integrationHub = new IntegrationHub();
