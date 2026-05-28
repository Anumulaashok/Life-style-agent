import { createId } from '../ai/utils/id';
import { aiService } from '../services/ai/AIService';
import type { AccessibilityActionStep } from '../accessibility/types';
import type { ExecutionPlan, ExecutionPlanStep } from './types';

const APP_PACKAGES: Record<string, string> = {
  slack: 'com.Slack',
  jira: 'com.atlassian.android.jira.core',
  chrome: 'com.android.chrome',
  calendar: 'com.google.android.calendar',
  notes: 'com.google.android.keep',
  github: 'com.github.android',
};

function parseStepsFromAi(text: string, goal: string): ExecutionPlanStep[] {
  const lines = text
    .split('\n')
    .map(l => l.replace(/^[\d\-*•.]+\s*/, '').trim())
    .filter(Boolean);

  return lines.slice(0, 8).map((line, i) => {
    const lower = line.toLowerCase();
    let kind: ExecutionPlanStep['kind'] = 'ai_task';
    let accessibility: AccessibilityActionStep | undefined;
    let risk: ExecutionPlanStep['risk'] = 'low';

    if (/open\s+(\w+)/i.test(line)) {
      const app = line.match(/open\s+(\w+)/i)?.[1]?.toLowerCase() ?? '';
      const pkg = APP_PACKAGES[app];
      if (pkg) {
        kind = 'accessibility';
        accessibility = {
          type: 'open_app',
          packageName: pkg,
          label: `Open ${app}`,
          risk: 'low',
        };
      }
    } else if (/click|tap|press/i.test(lower)) {
      kind = 'accessibility';
      const target = line.match(/"([^"]+)"/)?.[1] ?? line.split(' ').pop() ?? '';
      accessibility = {
        type: 'click_text',
        target,
        partialMatch: true,
        label: line,
        risk: 'medium',
      };
      risk = 'medium';
    } else if (/type|fill|enter/i.test(lower)) {
      kind = 'accessibility';
      accessibility = {
        type: 'set_text',
        target: 'message',
        value: '[draft]',
        label: line,
        risk: 'medium',
      };
      risk = 'medium';
    } else if (/remind|schedule/i.test(lower)) {
      kind = 'reminder';
      risk = 'low';
    }

    return {
      id: createId('step'),
      kind,
      title: line.slice(0, 80),
      description: line,
      risk,
      accessibility,
      optional: i > 4,
    };
  });
}

export class ActionPlanner {
  async planFromGoal(goal: string, context?: string): Promise<ExecutionPlan> {
    const prompt = `Break this goal into 5-8 concrete Android productivity steps. Be specific about apps (Slack, Calendar, Jira, Notes, Chrome). One step per line, no numbering prefixes.

Goal: ${goal}
${context ? `Context: ${context}` : ''}`;

    let summary = `Plan for: ${goal}`;
    let stepLines = '';

    try {
      const result = await aiService.generate(
        [
          { role: 'system', content: 'You are LifePilot execution planner. Output only step lines.' },
          { role: 'user', content: prompt },
        ],
        { temperature: 0.4, maxOutputTokens: 600 },
      );
      stepLines = result.text;
      summary = result.text.split('\n')[0]?.slice(0, 120) ?? summary;
    } catch {
      stepLines = [
        'Create preparation checklist in notes',
        'Open calendar and schedule reminders',
        'Summarize saved topics from memory',
        'Schedule focus practice session',
        'Set end-of-day review reminder',
      ].join('\n');
    }

    const steps =
      parseStepsFromAi(stepLines, goal).length > 0
        ? parseStepsFromAi(stepLines, goal)
        : parseStepsFromAi(
            'Review goals\nOpen notes app\nSchedule reminders\nStart focus session',
            goal,
          );

    return {
      id: createId('plan'),
      goal,
      summary,
      steps,
      estimatedMinutes: Math.min(60, steps.length * 8),
      createdAt: Date.now(),
    };
  }
}

export const actionPlanner = new ActionPlanner();
