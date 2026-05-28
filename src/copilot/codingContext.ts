const CODING_PACKAGES = new Set([
  'com.github.android',
  'com.termux',
  'com.android.chrome',
  'org.mozilla.firefox',
  'com.microsoft.emmx',
  'com.atlassian.android.jira.core',
  'com.Slack',
  'com.google.android.apps.docs',
]);

const CODING_KEYWORDS = [
  'vscode',
  'github',
  'gitlab',
  'stack overflow',
  'terminal',
  'gradle',
  'npm',
  'typescript',
  'kotlin',
  'react native',
];

export function isCodingContext(
  packageName?: string,
  appName?: string,
  ocrText?: string,
): boolean {
  if (packageName && CODING_PACKAGES.has(packageName)) return true;
  const label = `${appName ?? ''} ${packageName ?? ''}`.toLowerCase();
  if (CODING_KEYWORDS.some(k => label.includes(k))) return true;
  if (ocrText && /error|exception|stack trace|commit|pull request|api|function/i.test(ocrText)) {
    return true;
  }
  return false;
}

export const CODING_QUICK_ACTIONS = [
  { id: 'explain_error', label: 'Explain error', prompt: 'Explain this error and suggest fixes' },
  { id: 'summarize_logs', label: 'Summarize logs', prompt: 'Summarize these logs and highlight failures' },
  { id: 'commit_msg', label: 'Commit message', prompt: 'Suggest a conventional commit message' },
  { id: 'api_explain', label: 'Explain API', prompt: 'Explain this API usage simply' },
  { id: 'pr_summary', label: 'Summarize PR', prompt: 'Summarize this pull request for review' },
] as const;
