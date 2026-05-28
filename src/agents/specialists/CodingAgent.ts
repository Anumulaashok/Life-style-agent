import { BaseSpecialist } from './BaseSpecialist';

export class CodingAgent extends BaseSpecialist {
  readonly id = 'coding' as const;
  readonly name = 'Coding Assistant';
  readonly description = 'Node, React, Java, Spring Boot, Python';

  async explainError(error: string, stack: string, language: string) {
    return this.runTool(
      'explain_error',
      'Explain error',
      'Analyze stack trace',
      { error, stack, language },
    );
  }

  async suggestCommit(summary: string, scope = 'app') {
    return this.runTool(
      'suggest_commit',
      'Commit message',
      'Suggested commit message',
      { summary, scope },
    );
  }

  async generateTodos(discussion: string) {
    return this.runTool(
      'generate_code_todos',
      'Code TODOs',
      'TODOs from discussion',
      { discussion },
    );
  }
}

export const codingAgent = new CodingAgent();
