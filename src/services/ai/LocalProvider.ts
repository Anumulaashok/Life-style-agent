import type {
  AIMessage,
  GenerateOptions,
  GenerateResult,
  IModelProvider,
  StreamCallbacks,
} from './types';

const RULE_RESPONSES: { pattern: RegExp; reply: string }[] = [
  {
    pattern: /plan|schedule|today/i,
    reply:
      'I built an offline plan from your tasks. Open the Dashboard tab for your daily schedule and focus windows.',
  },
  {
    pattern: /focus|distract/i,
    reply:
      'Focus tip: start a 25-minute sprint, silence notifications, and move distracting apps off your home screen.',
  },
  {
    pattern: /task|todo/i,
    reply:
      'Add tasks on the Tasks tab or tell me what to capture. I will prioritize them locally until cloud AI reconnects.',
  },
  {
    pattern: /motivat|tired|burnout/i,
    reply:
      'You have shipped harder days than this. One small win in the next 20 minutes — that is the move.',
  },
  {
    pattern: /hello|hi|hey/i,
    reply:
      'LifePilot local mode online. Gemini is offline — I can still plan, coach, and track your day.',
  },
];

/**
 * Lightweight offline provider — rule-based heuristics, no network.
 */
export class LocalProvider implements IModelProvider {
  readonly id = 'local' as const;
  readonly modelName = 'lifepilot-local-v1';

  isAvailable(): boolean {
    return true;
  }

  async generate(
    messages: AIMessage[],
    _options?: GenerateOptions,
  ): Promise<GenerateResult> {
    const text = this.resolveReply(messages);
    return { text, model: this.modelName, provider: 'local' };
  }

  async generateStream(
    messages: AIMessage[],
    callbacks: StreamCallbacks,
    _options?: GenerateOptions,
  ): Promise<void> {
    const text = this.resolveReply(messages);
    const words = text.split(' ');
    let accumulated = '';

    for (let i = 0; i < words.length; i++) {
      const token = (i === 0 ? '' : ' ') + words[i];
      accumulated += token;
      callbacks.onToken(token);
      await new Promise<void>(r => setTimeout(() => r(), 25));
    }

    callbacks.onComplete(accumulated);
  }

  private resolveReply(messages: AIMessage[]): string {
    const lastUser = [...messages].reverse().find(m => m.role === 'user');
    const content = lastUser?.content ?? '';

    for (const rule of RULE_RESPONSES) {
      if (rule.pattern.test(content)) {
        return rule.reply;
      }
    }

    return `Offline mode: I heard "${content.slice(0, 80)}". Connect GEMINI_API_KEY for full intelligence, or try "plan my day" / "focus mode".`;
  }
}
