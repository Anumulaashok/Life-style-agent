import pg from 'pg';
import { config, hasPostgres } from '../config.js';
export const pool = hasPostgres
    ? new pg.Pool({ connectionString: config.DATABASE_URL })
    : null;
/** In-memory fallback when DATABASE_URL is unset (local dev). */
export const memoryDb = {
    users: new Map(),
    sync: new Map(),
    workflows: new Map(),
    agentRuns: new Map(),
};
