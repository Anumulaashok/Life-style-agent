import AsyncStorage from '@react-native-async-storage/async-storage';

import { createId } from '../ai/utils/id';
import { actionMemoryEngine } from '../memory/actionMemory/ActionMemoryEngine';
import type { AuditEntry } from './types';

const KEY = '@lifepilot/audit-log';

export class AuditLog {
  private entries: AuditEntry[] = [];
  private hydrated = false;

  async hydrate(): Promise<void> {
    if (this.hydrated) return;
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) this.entries = JSON.parse(raw) as AuditEntry[];
    } catch {
      // ignore
    }
    this.hydrated = true;
  }

  async record(
    partial: Omit<AuditEntry, 'id' | 'timestamp'>,
  ): Promise<AuditEntry> {
    const entry: AuditEntry = {
      ...partial,
      id: createId('audit'),
      timestamp: Date.now(),
    };
    this.entries = [entry, ...this.entries].slice(0, 200);
    actionMemoryEngine.capture(
      'execution',
      entry.label,
      entry.detail,
      { success: entry.success, risk: entry.risk, type: entry.type },
    );
    await AsyncStorage.setItem(KEY, JSON.stringify(this.entries));
    return entry;
  }

  getRecent(limit = 30): AuditEntry[] {
    return this.entries.slice(0, limit);
  }

  getReplayHistory(): AuditEntry[] {
    return this.entries.filter(e => e.type === 'execution_step');
  }
}

export const auditLog = new AuditLog();
