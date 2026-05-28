import type { SpecialistAgentId } from '../types';
import { actionEngine } from '../orchestrator/ActionExecutionEngine';

export abstract class BaseSpecialist {
  abstract readonly id: SpecialistAgentId;
  abstract readonly name: string;
  abstract readonly description: string;

  protected async runTool(
    toolName: string,
    title: string,
    description: string,
    payload: Record<string, unknown>,
  ) {
    return actionEngine.propose(this.id, toolName, title, description, payload);
  }
}
