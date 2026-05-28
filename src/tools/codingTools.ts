import type { AgentToolDefinition } from './types';

const STACK_HINTS: Record<string, string> = {
  node: 'Node.js — check async/await, unhandled rejections, and module resolution.',
  react: 'React — verify hooks rules, keys in lists, and stale closures.',
  java: 'Java — inspect null safety, generics, and Spring bean wiring.',
  spring: 'Spring Boot — check component scan, profiles, and dependency injection.',
  python: 'Python — verify virtualenv, imports, and indentation blocks.',
};

export const explainErrorTool: AgentToolDefinition = {
  name: 'explain_error',
  description: 'Explain a code error or stack trace',
  risk: 'low',
  requiresApproval: false,
  async execute(args) {
    const error = String(args.error ?? '');
    const stack = String(args.stack ?? '');
    const lang = String(args.language ?? 'node').toLowerCase();
    const hint = STACK_HINTS[lang] ?? 'Review the top stack frame first.';
    return {
      success: true,
      message: `${hint}\n\nLikely issue near: ${stack.split('\n')[0] || error.slice(0, 120)}`,
      data: { error, language: lang },
    };
  },
};

export const suggestCommitTool: AgentToolDefinition = {
  name: 'suggest_commit',
  description: 'Suggest a git commit message from changes summary',
  risk: 'low',
  requiresApproval: false,
  async execute(args) {
    const summary = String(args.summary ?? 'update code');
    const scope = String(args.scope ?? 'app');
    const msg = `feat(${scope}): ${summary.slice(0, 72)}`;
    return { success: true, message: msg, data: { commitMessage: msg } };
  },
};

export const codeTodosTool: AgentToolDefinition = {
  name: 'generate_code_todos',
  description: 'Generate TODO items from a code discussion',
  risk: 'low',
  requiresApproval: false,
  async execute(args) {
    const discussion = String(args.discussion ?? '');
    const lines = discussion
      .split(/[.!\n]/)
      .map(s => s.trim())
      .filter(s => s.length > 8)
      .slice(0, 5);
    return {
      success: true,
      message: `Generated ${lines.length} TODOs`,
      data: { todos: lines },
    };
  },
};
