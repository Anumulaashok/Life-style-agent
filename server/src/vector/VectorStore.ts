import { pool } from '../db/pool.js';
import { hasPostgres } from '../config.js';

export interface VectorDocument {
  id: string;
  userId: string;
  text: string;
  metadata: Record<string, unknown>;
  embedding?: number[];
}

/** Lightweight vector store — pgvector when available, else keyword fallback. */
export class VectorStore {
  private memoryVectors = new Map<string, VectorDocument[]>();

  async upsert(doc: VectorDocument): Promise<void> {
    if (hasPostgres && pool && doc.embedding) {
      await pool.query(
        `INSERT INTO memory_nodes (id, user_id, node_type, label, description, metadata, embedding)
         VALUES ($1, $2, $3, $4, $5, $6, $7::vector)
         ON CONFLICT (id) DO UPDATE SET label = $4, description = $5, metadata = $6, embedding = $7::vector, updated_at = NOW()`,
        [
          doc.id,
          doc.userId,
          String(doc.metadata.type ?? 'memory'),
          doc.text.slice(0, 200),
          doc.text,
          doc.metadata,
          `[${doc.embedding.join(',')}]`,
        ],
      );
      return;
    }

    const list = this.memoryVectors.get(doc.userId) ?? [];
    list.push(doc);
    this.memoryVectors.set(doc.userId, list.slice(-500));
  }

  async search(userId: string, query: string, limit = 10): Promise<VectorDocument[]> {
    const q = query.toLowerCase();
    if (hasPostgres && pool) {
      const res = await pool.query(
        `SELECT id, user_id, label, description, metadata FROM memory_nodes
         WHERE user_id = $1 AND (label ILIKE $2 OR description ILIKE $2)
         ORDER BY updated_at DESC LIMIT $3`,
        [userId, `%${q}%`, limit],
      );
      return res.rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        text: r.description ?? r.label,
        metadata: r.metadata ?? {},
      }));
    }

    const docs = this.memoryVectors.get(userId) ?? [];
    return docs
      .filter(d => d.text.toLowerCase().includes(q))
      .slice(0, limit);
  }
}

export const vectorStore = new VectorStore();
