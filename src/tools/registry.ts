import type { AgentToolDefinition, ToolResult } from './types';

class ToolRegistry {
  private tools = new Map<string, AgentToolDefinition>();

  register(tool: AgentToolDefinition): void {
    this.tools.set(tool.name, tool);
  }

  get(name: string): AgentToolDefinition | undefined {
    return this.tools.get(name);
  }

  list(): AgentToolDefinition[] {
    return Array.from(this.tools.values());
  }

  async execute(
    name: string,
    args: Record<string, unknown>,
  ): Promise<ToolResult> {
    const tool = this.tools.get(name);
    if (!tool) {
      return { success: false, message: `Unknown tool: ${name}` };
    }
    return tool.execute(args);
  }
}

export const toolRegistry = new ToolRegistry();
