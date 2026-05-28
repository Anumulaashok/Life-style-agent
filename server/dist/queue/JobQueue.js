import { Redis } from 'ioredis';
import { config, hasRedis } from '../config.js';
import { eventBus } from '../events/EventBus.js';
export class JobQueue {
    redis = hasRedis ? new Redis(config.REDIS_URL) : null;
    memory = [];
    handlers = new Map();
    processing = false;
    register(type, handler) {
        this.handlers.set(type, handler);
    }
    async enqueue(type, payload) {
        const job = {
            id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            type,
            payload,
            attempts: 0,
            maxAttempts: 3,
            createdAt: Date.now(),
        };
        if (this.redis) {
            await this.redis.lpush('lifepilot:jobs', JSON.stringify(job));
        }
        else {
            this.memory.push(job);
        }
        void this.process();
        return job.id;
    }
    async process() {
        if (this.processing)
            return;
        this.processing = true;
        while (true) {
            let job = null;
            if (this.redis) {
                const raw = await this.redis.rpop('lifepilot:jobs');
                if (!raw)
                    break;
                job = JSON.parse(raw);
            }
            else {
                job = this.memory.shift() ?? null;
                if (!job)
                    break;
            }
            const handler = this.handlers.get(job.type);
            if (!handler)
                continue;
            try {
                job.attempts += 1;
                await handler(job);
            }
            catch (err) {
                if (job.attempts < job.maxAttempts) {
                    if (this.redis) {
                        await this.redis.lpush('lifepilot:jobs', JSON.stringify(job));
                    }
                    else {
                        this.memory.push(job);
                    }
                }
                else {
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
