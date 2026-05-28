import AsyncStorage from '@react-native-async-storage/async-storage';

import type { PluginDefinition, PluginId, PluginTool } from './types';

const STORAGE_KEY = '@lifepilot/plugins';

const BUILTIN_PLUGINS: PluginDefinition[] = [
  {
    id: 'slack',
    name: 'Slack',
    description: 'Draft replies, summarize channels',
    icon: '💬',
    enabled: false,
    configured: false,
    tools: ['draft_slack_reply', 'summarize_channel'],
  },
  {
    id: 'gmail',
    name: 'Gmail',
    description: 'Email triage and draft responses',
    icon: '📧',
    enabled: false,
    configured: false,
    tools: ['draft_email', 'summarize_inbox'],
  },
  {
    id: 'github',
    name: 'GitHub',
    description: 'PR summaries, issue triage',
    icon: '🐙',
    enabled: false,
    configured: false,
    tools: ['summarize_pr', 'suggest_review'],
  },
  {
    id: 'jira',
    name: 'Jira',
    description: 'Ticket creation and sprint summaries',
    icon: '📋',
    enabled: false,
    configured: false,
    tools: ['create_jira_ticket', 'sprint_summary'],
  },
  {
    id: 'notion',
    name: 'Notion',
    description: 'Notes capture and page summaries',
    icon: '📝',
    enabled: false,
    configured: false,
    tools: ['capture_note', 'summarize_page'],
  },
  {
    id: 'google_calendar',
    name: 'Google Calendar',
    description: 'Schedule events and find focus blocks',
    icon: '📅',
    enabled: false,
    configured: false,
    tools: ['schedule_event', 'find_focus_block'],
  },
];

export class PluginRegistry {
  private plugins: PluginDefinition[] = [...BUILTIN_PLUGINS];

  async hydrate(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as PluginDefinition[];
        this.plugins = BUILTIN_PLUGINS.map(b => {
          const match = saved.find(s => s.id === b.id);
          return match ? { ...b, enabled: match.enabled, configured: match.configured } : b;
        });
      }
    } catch {
      // ignore
    }
  }

  getPlugins(): PluginDefinition[] {
    return [...this.plugins];
  }

  getEnabledTools(): PluginTool[] {
    return this.plugins
      .filter(p => p.enabled)
      .flatMap(p =>
        p.tools.map(t => ({
          name: t,
          description: `${p.name} integration`,
          pluginId: p.id,
          requiresApproval: true,
        })),
      );
  }

  async setEnabled(id: PluginId, enabled: boolean): Promise<void> {
    this.plugins = this.plugins.map(p =>
      p.id === id ? { ...p, enabled, configured: enabled } : p,
    );
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.plugins));
  }
}

export const pluginRegistry = new PluginRegistry();
