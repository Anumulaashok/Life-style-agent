import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AgentToolDefinition } from './types';

const NOTES_KEY = '@lifepilot/notes';

export const createNoteTool: AgentToolDefinition = {
  name: 'create_note',
  description: 'Save a note locally',
  risk: 'low',
  requiresApproval: false,
  async execute(args) {
    const content = String(args.content ?? '');
    const title = String(args.title ?? 'Note');
    const raw = await AsyncStorage.getItem(NOTES_KEY);
    const notes = raw ? JSON.parse(raw) : [];
    const entry = { id: `note-${Date.now()}`, title, content, createdAt: Date.now() };
    notes.unshift(entry);
    await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(notes.slice(0, 50)));
    return { success: true, message: `Note saved: ${title}`, data: entry };
  },
};
