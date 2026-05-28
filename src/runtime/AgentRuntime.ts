import AsyncStorage from '@react-native-async-storage/async-storage';

import { createId } from '../ai/utils/id';
import { backgroundTaskManager } from '../platform/background/BackgroundTaskManager';
import { cloudApi } from '../cloud/CloudApiClient';
import { workflowEngine } from '../agents/orchestrator/WorkflowEngine';
import type { PersistentAgent, ScheduledRoutine } from './types';

const AGENTS_KEY = '@lifepilot/runtime-agents';
const ROUTINES_KEY = '@lifepilot/runtime-routines';

const DEFAULT_AGENTS: PersistentAgent[] = [
  { id: 'pa-1', agentId: 'morning_planning', name: 'Morning Planning', status: 'scheduled', enabled: true, intervalMs: 0 },
  { id: 'pa-2', agentId: 'coding_sprint', name: 'Coding Sprint', status: 'idle', enabled: true },
  { id: 'pa-3', agentId: 'meeting_prep', name: 'Meeting Prep', status: 'idle', enabled: true },
  { id: 'pa-4', agentId: 'burnout_prevention', name: 'Burnout Prevention', status: 'idle', enabled: true },
];

export class AgentRuntime {
  private agents: PersistentAgent[] = [];
  private routines: ScheduledRoutine[] = [];
  private initialized = false;

  async hydrate(): Promise<void> {
    if (this.initialized) return;
    try {
      const [a, r] = await Promise.all([
        AsyncStorage.getItem(AGENTS_KEY),
        AsyncStorage.getItem(ROUTINES_KEY),
      ]);
      this.agents = a ? JSON.parse(a) : [...DEFAULT_AGENTS];
      this.routines = r ? JSON.parse(r) : this.defaultRoutines();
    } catch {
      this.agents = [...DEFAULT_AGENTS];
      this.routines = this.defaultRoutines();
    }
    this.registerSchedulers();
    this.initialized = true;
  }

  getAgents(): PersistentAgent[] {
    return [...this.agents];
  }

  getRoutines(): ScheduledRoutine[] {
    return [...this.routines];
  }

  async runAgent(agentId: string, input: string): Promise<unknown> {
    const agent = this.agents.find(a => a.agentId === agentId);
    if (agent) {
      agent.status = 'running';
      agent.lastRunAt = Date.now();
    }

    let result: unknown;
    if (cloudApi.isConfigured) {
      result = await cloudApi.runAgent(input, false);
    } else {
      result = { local: true, agentId, input };
    }

    if (agent) agent.status = 'idle';
    await this.persist();
    return result;
  }

  async triggerWorkflow(workflowId: string): Promise<void> {
    await workflowEngine.execute(workflowId);
  }

  private defaultRoutines(): ScheduledRoutine[] {
    return [
      {
        id: createId('routine'),
        label: 'Morning plan',
        agentId: 'morning_planning',
        hour: 8,
        minute: 30,
        days: [1, 2, 3, 4, 5],
        enabled: true,
      },
      {
        id: createId('routine'),
        label: 'EOD summary',
        agentId: 'burnout_prevention',
        hour: 18,
        minute: 0,
        days: [1, 2, 3, 4, 5],
        enabled: true,
      },
    ];
  }

  private registerSchedulers(): void {
    backgroundTaskManager.register({
      id: 'agent_runtime_tick',
      intervalMs: 60_000,
      runInBackground: false,
      fn: () => {
        void this.tickRoutines();
      },
    });
  }

  private async tickRoutines(): Promise<void> {
    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();
    const day = now.getDay();

    for (const routine of this.routines) {
      if (!routine.enabled || !routine.days.includes(day)) continue;
      if (routine.hour === hour && routine.minute === minute) {
        await this.runAgent(routine.agentId, `Run scheduled routine: ${routine.label}`);
      }
    }
  }

  private async persist(): Promise<void> {
    await AsyncStorage.setItem(AGENTS_KEY, JSON.stringify(this.agents));
    await AsyncStorage.setItem(ROUTINES_KEY, JSON.stringify(this.routines));
  }
}

export const agentRuntime = new AgentRuntime();
