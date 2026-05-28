export interface PromptTemplate {
  id: string;
  name: string;
  template: string;
  variables: string[];
}

export class PromptTemplateSystem {
  private templates = new Map<string, PromptTemplate>();

  register(template: PromptTemplate): void {
    this.templates.set(template.id, template);
  }

  render(id: string, variables: Record<string, string>): string {
    const template = this.templates.get(id);
    if (!template) {
      throw new Error(`Prompt template "${id}" not found`);
    }

    let output = template.template;
    for (const key of template.variables) {
      output = output.replace(
        new RegExp(`\\{\\{${key}\\}\\}`, 'g'),
        variables[key] ?? '',
      );
    }
    return output;
  }
}

export const promptTemplates = new PromptTemplateSystem();

promptTemplates.register({
  id: 'chat_with_memory',
  name: 'Chat with memory context',
  template: `{{system}}

User memory context:
{{memory}}

User message:
{{message}}`,
  variables: ['system', 'memory', 'message'],
});

promptTemplates.register({
  id: 'task_parse',
  name: 'Parse tasks from natural language',
  template: `User said: "{{input}}"

Existing tasks: {{existingTasks}}

Extract and prioritize new tasks.`,
  variables: ['input', 'existingTasks'],
});
