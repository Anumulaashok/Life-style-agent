import { env, isGeminiConfigured } from '../../config/env';
import { GeminiProvider } from './GeminiProvider';
import { LocalProvider } from './LocalProvider';
import { createHybridRouter, type HybridRoute } from './HybridRouter';
import { geminiQuotaManager } from './GeminiQuotaManager';
import type { GeminiQuotaStatus } from './GeminiQuotaManager';
import { responseCache } from './ResponseCache';
import type {
  AIMessage,
  GenerateOptions,
  GenerateResult,
  IModelProvider,
  ModelProviderId,
  StreamCallbacks,
} from './types';

export type { HybridRoute };

/**
 * Centralized AI service — hybrid cloud/local routing with response cache.
 */
class AIService {
  private providers = new Map<ModelProviderId, IModelProvider>();
  private activeProviderId: ModelProviderId = 'gemini';
  private hybridRouter = createHybridRouter(env.geminiModel);
  lastRoute: HybridRoute | null = null;

  constructor() {
    this.registerProvider(new GeminiProvider(env.geminiModel));
    this.registerProvider(new LocalProvider());
  }

  async initialize(): Promise<void> {
    await responseCache.hydrate();
    const status = await geminiQuotaManager.hydrate(env.geminiModel);
    if (isGeminiConfigured()) {
      await geminiQuotaManager.fetchRemoteModelInfo(
        env.geminiApiKey,
        env.geminiModel,
      );
    }
    this.quotaStatus = status;
  }

  quotaStatus: GeminiQuotaStatus | null = null;

  getQuotaStatus(): GeminiQuotaStatus {
    return this.quotaStatus ?? geminiQuotaManager.getStatus();
  }

  registerProvider(provider: IModelProvider): void {
    this.providers.set(provider.id, provider);
    if (provider.id === 'gemini') {
      this.hybridRouter.setCloudProvider(provider);
    }
  }

  setActiveProvider(id: ModelProviderId): void {
    if (!this.providers.has(id)) {
      throw new Error(`Provider "${id}" is not registered.`);
    }
    this.activeProviderId = id;
  }

  getActiveProvider(): IModelProvider {
    const provider = this.providers.get(this.activeProviderId);
    if (!provider) {
      throw new Error('No AI provider registered.');
    }
    return provider;
  }

  isConfigured(): boolean {
    return isGeminiConfigured();
  }

  async generate(
    messages: AIMessage[],
    options?: GenerateOptions,
  ): Promise<GenerateResult> {
    const result = await this.hybridRouter.generate(messages, options);
    this.lastRoute = result.meta.route;
    return result;
  }

  async generateStream(
    messages: AIMessage[],
    callbacks: StreamCallbacks,
    options?: GenerateOptions,
  ): Promise<void> {
    const meta = await this.hybridRouter.generateStream(messages, callbacks, options);
    this.lastRoute = meta.route;
  }
}

export const aiService = new AIService();
