import { Redis } from 'ioredis';

import { config, hasRedis } from '../config.js';
import { eventBus } from '../events/EventBus.js';

export interface QueueJob {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  attempts: number;
  maxAttempts: number;
  createdAt: number;
}

type JobHandler = (job: QueueJob) => Promise<void>;

export class JobQueue {
  private redis: Redis | null = hasRedis ? new Redis(config.REDIS_URL!) : null;
  private memory: QueueJob[] = [];
  private handlers = new Map<string, JobHandler>();
  private processing = false;

  register(type: string, handler: JobHandler): void {
    this.handlers.set(type, handler);
  }

  async enqueue(type: string, payload: Record<string, unknown>): Promise<string> {
    const job: QueueJob = {
      id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      payload,
      attempts: 0,
      maxAttempts: 3,
      createdAt: Date.now(),
    };

    if (this.redis) {
      await this.redis.lpush('lifepilot:jobs', JSON.stringify(job));
    } else {
      this.memory.push(job);
    }

    void this.process();
    return job.id;
  }

  private async process(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    while (true) {
      let job: QueueJob | null = null;

      if (this.redis) {
        const raw = await this.redis.rpop('lifepilot:jobs');
        if (!raw) break;
        job = JSON.parse(raw) as QueueJob;
      } else {
        job = this.memory.shift() ?? null;
        if (!job) break;
      }

      const handler = this.handlers.get(job.type);
      if (!handler) continue;

      try {
        job.attempts += 1;
        await handler(job);
      } catch (err) {
        if (job.attempts < job.maxAttempts) {
          if (this.redis) {
            await this.redis.lpush('lifepilot:jobs', JSON.stringify(job));
          } else {
            this.memory.push(job);
          }
        } else {
          eventBus.publish({
            type: 'execution.failed',
            runId: job.id,
            reason: err instanceof Error ? err.message : String(err),
          });
        }
      }
    }

    this.processing = false;
  }
}

export const jobQueue = new JobQueue();
