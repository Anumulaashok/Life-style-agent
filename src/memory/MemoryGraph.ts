import AsyncStorage from '@react-native-async-storage/async-storage';

import type { MemoryEdge, MemoryGraphSnapshot, MemoryNode } from './types';

const STORAGE_KEY = '@lifepilot/memory-graph';

class MemoryGraph {
  private nodes = new Map<string, MemoryNode>();
  private edges: MemoryEdge[] = [];
  private hydrated = false;

  async hydrate(): Promise<void> {
    if (this.hydrated) return;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const snap: MemoryGraphSnapshot = JSON.parse(raw);
        snap.nodes.forEach(n => this.nodes.set(n.id, n));
        this.edges = snap.edges;
      }
    } catch {
      // ignore
    }
    this.hydrated = true;
  }

  async persist(): Promise<void> {
    const snap: MemoryGraphSnapshot = {
      nodes: Array.from(this.nodes.values()),
      edges: this.edges,
      lastUpdated: Date.now(),
    };
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
  }

  addGoal(title: string, description: string): MemoryNode {
    return this.addNode('goal', title, description);
  }

  addHabit(label: string, description?: string): MemoryNode {
    return this.addNode('habit', label, description);
  }

  addPattern(label: string, relatesToId?: string): MemoryNode {
    const node = this.addNode('pattern', label);
    if (relatesToId) {
      this.link(node.id, relatesToId, 'relates', 0.7);
    }
    return node;
  }

  addLinkedNode(
    type: MemoryNode['type'],
    label: string,
    description?: string,
    metadata?: Record<string, unknown>,
  ): MemoryNode {
    const node = this.addNode(type, label, description);
    if (metadata) {
      node.metadata = metadata;
      this.nodes.set(node.id, node);
      void this.persist();
    }
    return node;
  }

  link(
    fromId: string,
    toId: string,
    relation: MemoryEdge['relation'],
    strength = 0.5,
  ): void {
    this.edges.push({
      id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      from: fromId,
      to: toId,
      relation,
      strength,
    });
  }

  query(search: string): { summary: string; nodes: MemoryNode[] } {
    const q = search.toLowerCase();
    const matched = Array.from(this.nodes.values()).filter(
      n =>
        n.label.toLowerCase().includes(q) ||
        n.description?.toLowerCase().includes(q),
    );
    const goals = Array.from(this.nodes.values()).filter(n => n.type === 'goal');
    const habits = Array.from(this.nodes.values()).filter(n => n.type === 'habit');

    const summary =
      matched.length > 0
        ? `Found ${matched.length} related memories.`
        : `You have ${goals.length} goals and ${habits.length} habits tracked.`;

    return {
      summary,
      nodes: matched.length > 0 ? matched : goals.slice(0, 5),
    };
  }

  getSnapshot(): MemoryGraphSnapshot {
    return {
      nodes: Array.from(this.nodes.values()),
      edges: this.edges,
      lastUpdated: Date.now(),
    };
  }

  recordBehavior(label: string, productivityImpact: number): void {
    const existing = Array.from(this.nodes.values()).find(
      n => n.type === 'behavior' && n.label === label,
    );
    if (existing) {
      existing.weight = (existing.weight + productivityImpact) / 2;
      existing.updatedAt = Date.now();
      this.nodes.set(existing.id, existing);
    } else {
      this.addNode('behavior', label, undefined, productivityImpact);
    }
  }

  private addNode(
    type: MemoryNode['type'],
    label: string,
    description?: string,
    weight = 1,
  ): MemoryNode {
    const node: MemoryNode = {
      id: `${type}-${Date.now()}`,
      type,
      label,
      description,
      weight,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    this.nodes.set(node.id, node);
    void this.persist();
    return node;
  }
}

export const memoryGraph = new MemoryGraph();
