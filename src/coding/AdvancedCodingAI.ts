import { aiService } from '../services/ai/AIService';
import { advancedMemoryGraph } from '../memory/AdvancedMemoryGraph';

export type CodeStack =
  | 'node'
  | 'react'
  | 'spring'
  | 'python'
  | 'mongodb'
  | 'postgres'
  | 'microservices';

export interface CodingAnalysis {
  summary: string;
  suggestions: string[];
  todos: string[];
  commitMessage?: string;
}

export class AdvancedCodingAI {
  async analyze(context: string, stack: CodeStack[] = ['node', 'react']): Promise<CodingAnalysis> {
    const memory = advancedMemoryGraph.semanticSearch('coding project');
    const result = await aiService.generate(
      [
        {
          role: 'system',
          content: `Expert coding copilot for ${stack.join(', ')}. Provide architecture notes, fixes, PR review, deployment tips. Output structured markdown.`,
        },
        {
          role: 'user',
          content: `Context:\n${context.slice(0, 8000)}\n\nMemory:\n${memory.summary}`,
        },
      ],
      { temperature: 0.35, maxOutputTokens: 1500 },
    );

    return {
      summary: result.text.split('\n')[0] ?? result.text,
      suggestions: this.extractBullets(result.text),
      todos: this.extractTodos(result.text),
    };
  }

  async reviewPullRequest(diff: string): Promise<string> {
    const result = await aiService.generate(
      [
        { role: 'system', content: 'Senior engineer PR review. Security, performance, style.' },
        { role: 'user', content: diff.slice(0, 12000) },
      ],
      { temperature: 0.3, maxOutputTokens: 1200 },
    );
    return result.text;
  }

  async suggestCommit(changes: string): Promise<string> {
    const result = await aiService.generate(
      [
        { role: 'system', content: 'Conventional commit message only.' },
        { role: 'user', content: changes.slice(0, 4000) },
      ],
      { temperature: 0.2, maxOutputTokens: 80 },
    );
    return result.text.trim();
  }

  async debugError(error: string, stack: CodeStack): Promise<string> {
    const result = await aiService.generate(
      [
        { role: 'system', content: `Debug assistant for ${stack}. Root cause, fix steps, prevention.` },
        { role: 'user', content: error.slice(0, 6000) },
      ],
      { temperature: 0.3, maxOutputTokens: 1000 },
    );
    return result.text;
  }

  private extractBullets(text: string): string[] {
    return text
      .split('\n')
      .filter(l => /^[-*•]/.test(l.trim()))
      .map(l => l.replace(/^[-*•]\s*/, '').trim())
      .slice(0, 6);
  }

  private extractTodos(text: string): string[] {
    return text
      .split('\n')
      .filter(l => /todo|fixme|action/i.test(l))
      .slice(0, 5);
  }
}

export const advancedCodingAI = new AdvancedCodingAI();
