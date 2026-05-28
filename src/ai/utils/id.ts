let counter = 0;

export function createId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}`;
}

export function createUserMessage(content: string) {
  return {
    id: createId('user'),
    role: 'user' as const,
    content,
    timestamp: Date.now(),
  };
}

export function createAssistantMessage(content: string, isStreaming = false) {
  return {
    id: createId('assistant'),
    role: 'assistant' as const,
    content,
    timestamp: Date.now(),
    isStreaming,
  };
}
