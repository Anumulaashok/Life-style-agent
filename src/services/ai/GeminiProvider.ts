import { GoogleGenerativeAI, type Content } from '@google/generative-ai';

import { env, isGeminiConfigured } from '../../config/env';
import { geminiQuotaManager } from './GeminiQuotaManager';
import type {
  AIMessage,
  GenerateOptions,
  GenerateResult,
  IModelProvider,
  StreamCallbacks,
} from './types';
import { withGeminiRetry } from './retry';
import { isGeminiQuotaError } from './geminiErrors';

function toGeminiHistory(messages: AIMessage[]): Content[] {
  const mapped = messages
    .filter(m => m.role !== 'system')
    .map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const firstUser = mapped.findIndex(m => m.role === 'user');
  const trimmed = firstUser > 0 ? mapped.slice(firstUser) : mapped;

  let end = trimmed.length;
  while (end > 0 && trimmed[end - 1].role === 'user') {
    end--;
  }

  return trimmed.slice(0, end);
}

export class GeminiProvider implements IModelProvider {
  readonly id = 'gemini' as const;
  readonly modelName: string;

  private client: GoogleGenerativeAI | null = null;

  constructor(modelName = env.geminiModel) {
    this.modelName = modelName;
    if (isGeminiConfigured()) {
      this.client = new GoogleGenerativeAI(env.geminiApiKey);
    }
  }

  isAvailable(): boolean {
    return this.client !== null;
  }

  private getModel(options?: GenerateOptions) {
    if (!this.client) {
      throw new Error(
        'Gemini API key missing. Add GEMINI_API_KEY to your .env file.',
      );
    }

    return this.client.getGenerativeModel({
      model: this.modelName,
      systemInstruction: options?.systemInstruction,
      generationConfig: {
        temperature: options?.temperature ?? 0.85,
        maxOutputTokens: options?.maxOutputTokens ?? 2048,
        responseMimeType: options?.jsonMode ? 'application/json' : undefined,
      },
    });
  }

  private async runGenerate(
    messages: AIMessage[],
    options?: GenerateOptions,
  ): Promise<string> {
    await geminiQuotaManager.acquireSlot();

    const model = this.getModel(options);
    const history = toGeminiHistory(messages.slice(0, -1));
    const last = messages[messages.length - 1];

    const text = await withGeminiRetry(async () => {
      if (history.length === 0) {
        const result = await model.generateContent(last?.content ?? '');
        return result.response.text();
      }

      const chat = model.startChat({ history });
      const result = await chat.sendMessage(last?.content ?? '');
      return result.response.text();
    });

    geminiQuotaManager.recordSuccess();
    return text;
  }

  async generate(
    messages: AIMessage[],
    options?: GenerateOptions,
  ): Promise<GenerateResult> {
    const text = await this.runGenerate(messages, options);
    return { text, model: this.modelName, provider: 'gemini' };
  }

  async generateStream(
    messages: AIMessage[],
    callbacks: StreamCallbacks,
    options?: GenerateOptions,
  ): Promise<void> {
    try {
      await geminiQuotaManager.acquireSlot();

      const model = this.getModel(options);
      const history = toGeminiHistory(messages.slice(0, -1));
      const last = messages[messages.length - 1];

      await withGeminiRetry(async () => {
        let fullText = '';

        if (history.length === 0) {
          const streamResult = await model.generateContentStream(
            last?.content ?? '',
          );
          for await (const chunk of streamResult.stream) {
            const token = chunk.text();
            if (token) {
              fullText += token;
              callbacks.onToken(token);
            }
          }
        } else {
          const chat = model.startChat({ history });
          const streamResult = await chat.sendMessageStream(
            last?.content ?? '',
          );
          for await (const chunk of streamResult.stream) {
            const token = chunk.text();
            if (token) {
              fullText += token;
              callbacks.onToken(token);
            }
          }
        }

        geminiQuotaManager.recordSuccess();
        callbacks.onComplete(fullText);
      });
    } catch (error) {
      if (isGeminiQuotaError(error)) {
        callbacks.onError(error);
        throw error;
      }

      // Hermes may not support ReadableStream — fall back to non-streaming once.
      try {
        const result = await this.generate(messages, options);
        const words = result.text.split(' ');
        let full = '';
        for (let i = 0; i < words.length; i++) {
          const token = (i === 0 ? '' : ' ') + words[i];
          full += token;
          callbacks.onToken(token);
          await new Promise<void>(r => setTimeout(r, 10));
        }
        callbacks.onComplete(full);
      } catch (fallbackError) {
        const err =
          fallbackError instanceof Error
            ? fallbackError
            : new Error(String(fallbackError));
        callbacks.onError(err);
        throw err;
      }
    }
  }
}
