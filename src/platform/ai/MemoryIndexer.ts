import { advancedMemoryGraph } from '../../memory/AdvancedMemoryGraph';
import { memoryGraph } from '../../memory/MemoryGraph';

export interface MemoryIndexEntry {
  id: string;
  label: string;
  tokens: string[];
  type: string;
}

export class MemoryIndexer {
  private index: MemoryIndexEntry[] = [];
  private lastBuilt = 0;

  async rebuild(force = false): Promise<void> {
    const now = Date.now();
    if (!force && now - this.lastBuilt < 60_000) return;

    await advancedMemoryGraph.hydrate();
    const snap = memoryGraph.getSnapshot();
    this.index = snap.nodes.map(n => ({
      id: n.id,
      label: n.label,
      type: n.type,
      tokens: `${n.label} ${n.description ?? ''}`
        .toLowerCase()
        .split(/\W+/)
        .filter(t => t.length > 2),
    }));
    this.lastBuilt = now;
  }

  search(query: string, limit = 10): MemoryIndexEntry[] {
    const tokens = query.toLowerCase().split(/\W+/).filter(Boolean);
    const scored = this.index.map(entry => {
      let score = 0;
      tokens.forEach(t => {
        if (entry.tokens.includes(t)) score += 2;
        if (entry.label.toLowerCase().includes(t)) score += 1;
      });
      return { entry, score };
    });
    return scored
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(s => s.entry);
  }
}

export const memoryIndexer = new MemoryIndexer();
