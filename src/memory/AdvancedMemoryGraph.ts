import AsyncStorage from '@react-native-async-storage/async-storage';

import { createId } from '../ai/utils/id';
import { memoryGraph } from './MemoryGraph';
import { smartMemoryGraph } from './SmartMemoryGraph';
import type { MemoryEdge, MemoryNode } from './types';

export interface MemoryTimelineEntry {
  id: string;
  timestamp: number;
  label: string;
  type: string;
  snippet: string;
}

export interface SemanticSearchResult {
  nodes: MemoryNode[];
  edges: MemoryEdge[];
  summary: string;
  query: string;
}

const TIMELINE_KEY = '@lifepilot/memory-timeline';

export class AdvancedMemoryGraph {
  private timeline: MemoryTimelineEntry[] = [];

  async hydrate(): Promise<void> {
    await smartMemoryGraph.hydrate();
    try {
      const raw = await AsyncStorage.getItem(TIMELINE_KEY);
      if (raw) this.timeline = JSON.parse(raw) as MemoryTimelineEntry[];
    } catch {
      // ignore
    }
  }

  getSnapshot() {
    return memoryGraph.getSnapshot();
  }

  addGoal(label: string, description?: string): MemoryNode {
    return this.remember('goal', label, description);
  }

  remember(
    type: MemoryNode['type'] | 'person' | 'project' | 'workflow' | 'goal',
    label: string,
    description?: string,
    metadata?: Record<string, unknown>,
  ): MemoryNode {
    let node: MemoryNode;
    switch (type) {
      case 'person':
        node = smartMemoryGraph.rememberPerson(label, description);
        break;
      case 'project':
        node = smartMemoryGraph.rememberProject(label, description);
        break;
      case 'workflow':
        node = smartMemoryGraph.rememberWorkflow(label, description);
        break;
      case 'goal':
        node = smartMemoryGraph.addGoal(label, description ?? '');
        break;
      default:
        node = memoryGraph.addLinkedNode(type as MemoryNode['type'], label, description, metadata);
    }

    this.appendTimeline(label, type, description ?? '');
    return node;
  }

  semanticSearch(query: string): SemanticSearchResult {
    const q = query.toLowerCase();
    const snap = memoryGraph.getSnapshot();
    const tokens = q.split(/\s+/).filter(Boolean);

    const scored = snap.nodes.map(node => {
      const hay = `${node.label} ${node.description ?? ''} ${JSON.stringify(node.metadata ?? {})}`.toLowerCase();
      let score = 0;
      tokens.forEach(t => {
        if (hay.includes(t)) score += 1;
      });
      if (/backend|interview|coding|slack|jira/i.test(q) && hay.includes(q.split(' ')[0] ?? '')) {
        score += 2;
      }
      return { node, score };
    });

    const nodes = scored
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map(s => s.node);

    const nodeIds = new Set(nodes.map(n => n.id));
    const edges = snap.edges.filter(e => nodeIds.has(e.from) || nodeIds.has(e.to));

    const related = this.getRelatedNodes(nodes[0]?.id, 2);

    return {
      nodes: nodes.length > 0 ? nodes : related,
      edges,
      summary:
        nodes.length > 0
          ? `Found ${nodes.length} memories related to "${query}".`
          : `No direct match — showing ${related.length} related nodes.`,
      query,
    };
  }

  queryTasksByTopic(topic: string): MemoryNode[] {
    const result = this.semanticSearch(topic);
    return result.nodes.filter(
      n => n.type === 'task' || n.type === 'goal' || n.metadata?.extendedType === 'project',
    );
  }

  recallDiscussions(topic: string, daysBack = 7): MemoryTimelineEntry[] {
    const since = Date.now() - daysBack * 86_400_000;
    const q = topic.toLowerCase();
    return this.timeline.filter(
      e => e.timestamp >= since && e.snippet.toLowerCase().includes(q),
    );
  }

  getTimeline(limit = 30): MemoryTimelineEntry[] {
    return [...this.timeline].sort((a, b) => b.timestamp - a.timestamp).slice(0, limit);
  }

  getRelatedNodes(nodeId: string | undefined, depth: number): MemoryNode[] {
    if (!nodeId || depth <= 0) return [];
    const snap = memoryGraph.getSnapshot();
    const relatedIds = new Set<string>();
    snap.edges.forEach(e => {
      if (e.from === nodeId) relatedIds.add(e.to);
      if (e.to === nodeId) relatedIds.add(e.from);
    });
    return snap.nodes.filter(n => relatedIds.has(n.id));
  }

  private appendTimeline(label: string, type: string, snippet: string): void {
    this.timeline.unshift({
      id: createId('tl'),
      timestamp: Date.now(),
      label,
      type,
      snippet: snippet.slice(0, 200),
    });
    this.timeline = this.timeline.slice(0, 200);
    void AsyncStorage.setItem(TIMELINE_KEY, JSON.stringify(this.timeline));
  }
}

export const advancedMemoryGraph = new AdvancedMemoryGraph();
