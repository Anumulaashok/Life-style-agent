import { BaseSpecialist } from './BaseSpecialist';

export class ResearchAgent extends BaseSpecialist {
  readonly id = 'research' as const;
  readonly name = 'Research Agent';
  readonly description = 'Summarize and organize research';

  async createResearchNote(title: string, content: string) {
    return this.runTool(
      'create_note',
      'Research note',
      title,
      { title, content },
    );
  }
}

export const researchAgent = new ResearchAgent();
