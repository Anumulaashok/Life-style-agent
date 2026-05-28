import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AgentToolDefinition } from './types';

const REMINDERS_KEY = '@lifepilot/reminders';

export const scheduleReminderTool: AgentToolDefinition = {
  name: 'schedule_reminder',
  description: 'Schedule a local reminder',
  risk: 'medium',
  requiresApproval: true,
  async execute(args) {
    const title = String(args.title ?? 'Reminder');
    const at = String(args.at ?? new Date(Date.now() + 3600_000).toISOString());
    const raw = await AsyncStorage.getItem(REMINDERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.push({ id: `rem-${Date.now()}`, title, at, createdAt: Date.now() });
    await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(list));
    return {
      success: true,
      message: `Reminder scheduled: "${title}" at ${at}`,
      data: { title, at },
    };
  },
};
