import type { AgentRunInput, AgentRunOutput } from './types';
import type { BaseAgent } from './BaseAgent';
import type { AgentId } from './types';

class AgentManager {
  private agents = new Map<AgentId, BaseAgent>();
  private defaultAgentId: AgentId = 'assistant';

  register(agent: BaseAgent): void {
    this.agents.set(agent.id, agent);
  }

  setDefaultAgent(id: AgentId): void {
    if (!this.agents.has(id)) {
      throw new Error(`Agent ${id} not registered`);
    }
    this.defaultAgentId = id;
  }

  getAgent(id?: AgentId): BaseAgent {
    const agentId = id ?? this.defaultAgentId;
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }
    return agent;
  }

  async run(
    input: AgentRunInput,
    agentId?: AgentId,
  ): Promise<AgentRunOutput> {
    return this.getAgent(agentId).run(input);
  }

  async runStream(
    input: AgentRunInput,
    onToken: (token: string) => void,
    agentId?: AgentId,
  ): Promise<AgentRunOutput> {
    return this.getAgent(agentId).runStream(input, onToken);
  }
}

export const agentManager = new AgentManager();
