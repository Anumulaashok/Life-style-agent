import { v4 as uuid } from 'uuid';
import { eventBus } from '../events/EventBus.js';
import { memoryDb, pool } from '../db/pool.js';
import { hasPostgres } from '../config.js';
export class SyncService {
    async push(userId, payload, deviceId) {
        const key = userId;
        let version = 1;
        if (hasPostgres && pool) {
            const last = await pool.query(`SELECT version FROM sync_snapshots WHERE user_id = $1 ORDER BY version DESC LIMIT 1`, [userId]);
            version = (last.rows[0]?.version ?? 0) + 1;
            await pool.query(`INSERT INTO sync_snapshots (id, user_id, device_id, version, payload, encrypted)
         VALUES ($1, $2, $3, $4, $5, $6)`, [uuid(), userId, deviceId ?? null, version, JSON.stringify(payload), false]);
        }
        else {
            const existing = memoryDb.sync.get(key);
            version = (existing?.version ?? 0) + 1;
            memoryDb.sync.set(key, { version, payload });
        }
        eventBus.publish({ type: 'sync.pushed', userId, version });
        return { version };
    }
    async pull(userId) {
        if (hasPostgres && pool) {
            const res = await pool.query(`SELECT version, payload FROM sync_snapshots WHERE user_id = $1 ORDER BY version DESC LIMIT 1`, [userId]);
            const row = res.rows[0];
            if (!row)
                return { version: 0, payload: null };
            return { version: row.version, payload: row.payload };
        }
        const snap = memoryDb.sync.get(userId);
        return {
            version: snap?.version ?? 0,
            payload: snap?.payload ?? null,
        };
    }
}
export const syncService = new SyncService();
