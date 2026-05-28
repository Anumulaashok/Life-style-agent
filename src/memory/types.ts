export type MemoryNodeType =
  | 'goal'
  | 'routine'
  | 'habit'
  | 'priority'
  | 'behavior'
  | 'task'
  | 'pattern';

export interface MemoryNode {
  id: string;
  type: MemoryNodeType;
  label: string;
  description?: string;
  weight: number;
  createdAt: number;
  updatedAt: number;
  metadata?: Record<string, unknown>;
}

export interface MemoryEdge {
  id: string;
  from: string;
  to: string;
  relation: 'supports' | 'blocks' | 'relates' | 'causes' | 'scheduled_with';
  strength: number;
}

export interface MemoryGraphSnapshot {
  nodes: MemoryNode[];
  edges: MemoryEdge[];
  lastUpdated: number;
}
