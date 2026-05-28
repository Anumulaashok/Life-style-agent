import type { AgentTool } from '../core/types';

class ToolExecutionEngine {
  private tools = new Map<string, AgentTool>();

  register(tool: AgentTool): void {
    this.tools.set(tool.name, tool);
  }

  list(): AgentTool[] {
    return Array.from(this.tools.values());
  }

  async execute(
    name: string,
    args: Record<string, unknown> = {},
  ): Promise<string> {
    const tool = this.tools.get(name);
    if (!tool) {
      throw new Error(`Tool "${name}" not registered`);
    }
    return tool.execute(args);
  }
}

export const toolEngine = new ToolExecutionEngine();
