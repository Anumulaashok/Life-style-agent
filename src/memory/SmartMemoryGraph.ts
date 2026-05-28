import { memoryGraph } from './MemoryGraph';
import type { MemoryEdge, MemoryNode } from './types';

export type ExtendedNodeType =
  | 'person'
  | 'app'
  | 'project'
  | 'workflow';

export class SmartMemoryGraph {
  private workflowPatterns = new Map<string, number>();

  async hydrate(): Promise<void> {
    await memoryGraph.hydrate();
  }

  rememberPerson(name: string, context?: string): MemoryNode {
    return memoryGraph.addLinkedNode('pattern', name, context, {
      extendedType: 'person',
    });
  }

  rememberApp(packageName: string, appName: string): MemoryNode {
    return memoryGraph.addLinkedNode('pattern', appName, packageName, {
      extendedType: 'app',
      packageName,
    });
  }

  rememberProject(name: string, description?: string): MemoryNode {
    return memoryGraph.addLinkedNode('routine', name, description, {
      extendedType: 'project',
    });
  }

  rememberWorkflow(name: string, description?: string): MemoryNode {
    this.workflowPatterns.set(name, (this.workflowPatterns.get(name) ?? 0) + 1);
    return memoryGraph.addLinkedNode('routine', name, description, {
      extendedType: 'workflow',
    });
  }

  linkNodes(fromId: string, toId: string, relation: MemoryEdge['relation']): void {
    memoryGraph.link(fromId, toId, relation, 0.8);
  }

  recordWorkflowRun(goal: string, success: boolean): void {
    memoryGraph.recordBehavior(
      success ? `workflow_success:${goal.slice(0, 40)}` : `workflow_fail:${goal.slice(0, 40)}`,
      success ? 0.9 : 0.2,
    );
  }

  getPreferredWorkflows(): string[] {
    return Array.from(this.workflowPatterns.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name);
  }

  querySmart(search: string): { summary: string; nodes: MemoryNode[] } {
    const base = memoryGraph.query(search);
    const snap = memoryGraph.getSnapshot();
    const extended = snap.nodes.filter(n => {
      const t = n.metadata?.extendedType as ExtendedNodeType | undefined;
      if (!t) return false;
      const q = search.toLowerCase();
      return (
        n.label.toLowerCase().includes(q) ||
        (n.description?.toLowerCase().includes(q) ?? false)
      );
    });
    return {
      summary: `${base.summary} Workflows tracked: ${this.workflowPatterns.size}.`,
      nodes: extended.length > 0 ? extended : base.nodes,
    };
  }

  getSnapshot() {
    return memoryGraph.getSnapshot();
  }

  addGoal(title: string, description: string) {
    return memoryGraph.addGoal(title, description);
  }
}

export const smartMemoryGraph = new SmartMemoryGraph();
