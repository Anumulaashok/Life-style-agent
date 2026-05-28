import { isGeminiConfigured } from '../../config/env';
import { GeminiProvider } from './GeminiProvider';
import { LocalProvider } from './LocalProvider';
import { responseCache } from './ResponseCache';
import { isGeminiQuotaError } from './geminiErrors';
import { geminiQuotaManager } from './GeminiQuotaManager';
import type {
  AIMessage,
  GenerateOptions,
  GenerateResult,
  IModelProvider,
  StreamCallbacks,
} from './types';

export type HybridRoute = 'cloud' | 'cache' | 'local';

export interface HybridGenerateMeta {
  route: HybridRoute;
  latencyMs: number;
  quotaNotice?: string;
}

function quotaFallbackPrefix(notice: string): string {
  return `⚠️ ${notice}\n\n`;
}

class HybridRouter {
  private cloudProvider: IModelProvider;
  private localProvider = new LocalProvider();

  constructor(cloudProvider: IModelProvider) {
    this.cloudProvider = cloudProvider;
  }

  setCloudProvider(provider: IModelProvider): void {
    this.cloudProvider = provider;
  }

  async generate(
    messages: AIMessage[],
    options?: GenerateOptions,
  ): Promise<GenerateResult & { meta: HybridGenerateMeta }> {
    const start = Date.now();
    const systemInstruction = options?.systemInstruction;

    const cached = responseCache.get(messages, systemInstruction);
    if (cached) {
      return {
        ...cached,
        meta: { route: 'cache', latencyMs: Date.now() - start },
      };
    }

    if (isGeminiConfigured() && this.cloudProvider.isAvailable()) {
      try {
        const result = await this.cloudProvider.generate(messages, options);
        await responseCache.set(messages, result, systemInstruction);
        return {
          ...result,
          meta: { route: 'cloud', latencyMs: Date.now() - start },
        };
      } catch (error) {
        if (isGeminiQuotaError(error)) {
          const local = await this.localProvider.generate(messages, options);
          return {
            ...local,
            text: quotaFallbackPrefix(error.message) + local.text,
            meta: {
              route: 'local',
              latencyMs: Date.now() - start,
              quotaNotice: error.message,
            },
          };
        }
      }
    }

    const local = await this.localProvider.generate(messages, options);
    return {
      ...local,
      meta: { route: 'local', latencyMs: Date.now() - start },
    };
  }

  async generateStream(
    messages: AIMessage[],
    callbacks: StreamCallbacks,
    options?: GenerateOptions,
  ): Promise<HybridGenerateMeta> {
    const start = Date.now();
    const systemInstruction = options?.systemInstruction;

    const cached = responseCache.get(messages, systemInstruction);
    if (cached) {
      const words = cached.text.split(' ');
      let full = '';
      for (let i = 0; i < words.length; i++) {
        const token = (i === 0 ? '' : ' ') + words[i];
        full += token;
        callbacks.onToken(token);
        await new Promise<void>(r => setTimeout(() => r(), 12));
      }
      callbacks.onComplete(full);
      return { route: 'cache', latencyMs: Date.now() - start };
    }

    if (isGeminiConfigured() && this.cloudProvider.isAvailable()) {
      try {
        let fullText = '';
        await this.cloudProvider.generateStream(
          messages,
          {
            onToken: token => {
              fullText += token;
              callbacks.onToken(token);
            },
            onComplete: text => {
              fullText = text || fullText;
              callbacks.onComplete(fullText);
              void responseCache.set(
                messages,
                {
                  text: fullText,
                  model: this.cloudProvider.modelName,
                  provider: 'gemini',
                },
                systemInstruction,
              );
            },
            onError: callbacks.onError,
          },
          options,
        );
        return { route: 'cloud', latencyMs: Date.now() - start };
      } catch (error) {
        if (isGeminiQuotaError(error)) {
          let full = quotaFallbackPrefix(error.message);
          callbacks.onToken(full);
          await this.localProvider.generateStream(
            messages,
            {
              onToken: t => {
                full += t;
                callbacks.onToken(t);
              },
              onComplete: text => {
                full = text || full;
                callbacks.onComplete(full);
              },
              onError: callbacks.onError,
            },
            options,
          );
          return {
            route: 'local',
            latencyMs: Date.now() - start,
            quotaNotice: error.message,
          };
        }
        callbacks.onError(error as Error);
      }
    }

    await this.localProvider.generateStream(messages, callbacks, options);
    return { route: 'local', latencyMs: Date.now() - start };
  }

  getQuotaStatus() {
    return geminiQuotaManager.getStatus();
  }
}

export function createHybridRouter(modelName: string): HybridRouter {
  return new HybridRouter(new GeminiProvider(modelName));
}
