import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasPostgres } from '../config.js';
import { pool } from './pool.js';
const __dirname = dirname(fileURLToPath(import.meta.url));
async function migrate() {
    if (!hasPostgres || !pool) {
        console.log('DATABASE_URL not set — skipping migration (in-memory mode).');
        return;
    }
    const sql = readFileSync(join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('PostgreSQL schema applied.');
    await pool.end();
}
migrate().catch(err => {
    console.error(err);
    process.exit(1);
});
