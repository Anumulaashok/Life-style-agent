export type ModelProviderId = 'gemini' | 'openai' | 'anthropic' | 'local';

export interface AIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface GenerateOptions {
  systemInstruction?: string;
  temperature?: number;
  maxOutputTokens?: number;
  jsonMode?: boolean;
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onComplete: (fullText: string) => void;
  onError: (error: Error) => void;
}

export interface GenerateResult {
  text: string;
  model: string;
  provider: ModelProviderId;
}

export interface IModelProvider {
  readonly id: ModelProviderId;
  readonly modelName: string;
  isAvailable(): boolean;
  generate(
    messages: AIMessage[],
    options?: GenerateOptions,
  ): Promise<GenerateResult>;
  generateStream(
    messages: AIMessage[],
    callbacks: StreamCallbacks,
    options?: GenerateOptions,
  ): Promise<void>;
}
