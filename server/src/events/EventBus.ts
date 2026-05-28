import { EventEmitter } from 'node:events';

export type LifePilotEvent =
  | { type: 'agent.started'; agentId: string; userId: string }
  | { type: 'agent.completed'; agentId: string; userId: string; output: unknown }
  | { type: 'sync.pushed'; userId: string; version: number }
  | { type: 'workflow.scheduled'; workflowId: string; userId: string }
  | { type: 'execution.failed'; runId: string; reason: string };

export class EventBus {
  private emitter = new EventEmitter();

  publish(event: LifePilotEvent): void {
    this.emitter.emit(event.type, event);
    this.emitter.emit('*', event);
  }

  subscribe(handler: (event: LifePilotEvent) => void): () => void {
    this.emitter.on('*', handler);
    return () => this.emitter.off('*', handler);
  }
}

export const eventBus = new EventBus();
