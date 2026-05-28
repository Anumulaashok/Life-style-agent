import AsyncStorage from '@react-native-async-storage/async-storage';

import { createId } from '../ai/utils/id';
import type { ExecutionPlanStep } from '../planner/types';
import type { RecordedWorkflow, RecordedWorkflowStep } from './types';

const STORAGE_KEY = '@lifepilot/recorded-workflows';

export class WorkflowRecorder {
  private recording = false;
  private currentName = '';
  private buffer: RecordedWorkflowStep[] = [];
  private workflows: RecordedWorkflow[] = [];
  private hydrated = false;

  async hydrate(): Promise<void> {
    if (this.hydrated) return;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.workflows = JSON.parse(raw) as RecordedWorkflow[];
      }
    } catch {
      // ignore
    }
    this.hydrated = true;
  }

  isRecording(): boolean {
    return this.recording;
  }

  startRecording(name: string): void {
    this.recording = true;
    this.currentName = name;
    this.buffer = [];
  }

  recordStep(label: string, action: ExecutionPlanStep): void {
    if (!this.recording) return;
    this.buffer.push({
      id: createId('rec'),
      label,
      action,
      timestamp: Date.now(),
    });
  }

  async stopRecording(): Promise<RecordedWorkflow | null> {
    if (!this.recording || this.buffer.length === 0) {
      this.recording = false;
      return null;
    }

    const workflow: RecordedWorkflow = {
      id: createId('wf'),
      name: this.currentName || 'Recorded workflow',
      steps: [...this.buffer],
      createdAt: Date.now(),
      playCount: 0,
    };

    this.workflows = [workflow, ...this.workflows].slice(0, 30);
    await this.persist();
    this.recording = false;
    this.buffer = [];
    return workflow;
  }

  getWorkflows(): RecordedWorkflow[] {
    return [...this.workflows];
  }

  getWorkflow(id: string): RecordedWorkflow | undefined {
    return this.workflows.find(w => w.id === id);
  }

  async markPlayed(id: string): Promise<void> {
    const wf = this.workflows.find(w => w.id === id);
    if (!wf) return;
    wf.playCount += 1;
    wf.lastPlayedAt = Date.now();
    await this.persist();
  }

  private async persist(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.workflows));
  }
}

export const workflowRecorder = new WorkflowRecorder();
