export type AgentRuntimeStatus = 'idle' | 'running' | 'scheduled' | 'paused';

export interface PersistentAgent {
  id: string;
  agentId: string;
  name: string;
  scheduleCron?: string;
  intervalMs?: number;
  lastRunAt?: number;
  nextRunAt?: number;
  status: AgentRuntimeStatus;
  enabled: boolean;
}

export interface ScheduledRoutine {
  id: string;
  label: string;
  agentId: string;
  hour: number;
  minute: number;
  days: number[];
  enabled: boolean;
}
