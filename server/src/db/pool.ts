import pg from 'pg';

import { config, hasPostgres } from '../config.js';

export const pool = hasPostgres
  ? new pg.Pool({ connectionString: config.DATABASE_URL })
  : null;

/** In-memory fallback when DATABASE_URL is unset (local dev). */
export const memoryDb = {
  users: new Map<string, Record<string, unknown>>(),
  sync: new Map<string, { version: number; payload: unknown }>(),
  workflows: new Map<string, Record<string, unknown>>(),
  agentRuns: new Map<string, Record<string, unknown>>(),
};
