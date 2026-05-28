import type { AIMessage, GenerateOptions } from '../../services/ai/types';
import { aiService } from '../../services/ai';
import type { AgentContext, AgentId, AgentRunInput, AgentRunOutput } from './types';

export abstract class BaseAgent {
  abstract readonly id: AgentId;
  abstract readonly name: string;

  protected abstract buildSystemInstruction(context: AgentContext): string;

  protected buildMessages(
    input: AgentRunInput,
    context: AgentContext,
  ): AIMessage[] {
    const system: AIMessage = {
      role: 'system',
      content: this.buildSystemInstruction(context),
    };

    return [
      system,
      ...context.conversationHistory.filter(m => m.role !== 'system'),
      { role: 'user', content: input.prompt },
    ];
  }

  protected getGenerateOptions(): GenerateOptions {
    return { temperature: 0.85, maxOutputTokens: 2048 };
  }

  async run(input: AgentRunInput): Promise<AgentRunOutput> {
    const messages = this.buildMessages(input, input.context);
    const result = await aiService.generate(messages, {
      systemInstruction: messages.find(m => m.role === 'system')?.content,
      ...this.getGenerateOptions(),
    });

    return {
      text: result.text,
      agentId: this.id,
    };
  }

  async runStream(
    input: AgentRunInput,
    onToken: (token: string) => void,
  ): Promise<AgentRunOutput> {
    const messages = this.buildMessages(input, input.context);
    let fullText = '';

    await new Promise<void>((resolve, reject) => {
      aiService
        .generateStream(
          messages.filter(m => m.role !== 'system'),
          {
            onToken: token => {
              fullText += token;
              onToken(token);
            },
            onComplete: text => {
              fullText = text;
              resolve();
            },
            onError: reject,
          },
          {
            systemInstruction: messages.find(m => m.role === 'system')?.content,
            ...this.getGenerateOptions(),
          },
        )
        .catch(reject);
    });

    return { text: fullText, agentId: this.id };
  }
}
