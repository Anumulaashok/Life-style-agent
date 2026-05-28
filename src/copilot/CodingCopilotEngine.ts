import { aiService } from '../services/ai/AIService';
import { screenshotOcrService } from '../ocr/ScreenshotOcrService';
import { visualUnderstanding } from '../vision/VisualUnderstandingEngine';
import { isCodingContext, CODING_QUICK_ACTIONS } from './codingContext';

export interface CodingCopilotInsight {
  active: boolean;
  packageName?: string;
  suggestions: typeof CODING_QUICK_ACTIONS;
  analysis?: string;
}

export class CodingCopilotEngine {
  async evaluate(
    packageName?: string,
    appName?: string,
  ): Promise<CodingCopilotInsight> {
    const ocr = (await screenshotOcrService.analyzeLatestCapture()) ?? '';
    const active = isCodingContext(packageName, appName, ocr);

    if (!active) {
      return { active: false, suggestions: CODING_QUICK_ACTIONS };
    }

    const visual = await visualUnderstanding.analyzeScreen({
      ocrText: ocr,
      includeUiTree: true,
    });

    return {
      active: true,
      packageName,
      suggestions: CODING_QUICK_ACTIONS,
      analysis: visual.summary,
    };
  }

  async runAction(
    actionId: (typeof CODING_QUICK_ACTIONS)[number]['id'],
    contextText?: string,
  ): Promise<string> {
    const action = CODING_QUICK_ACTIONS.find(a => a.id === actionId);
    if (!action) return 'Unknown coding action.';

    const text =
      contextText ?? (await screenshotOcrService.analyzeLatestCapture()) ?? '';

    const result = await aiService.generate(
      [
        {
          role: 'system',
          content:
            'You are LifePilot coding copilot. Be precise, actionable, and concise. Use markdown for code.',
        },
        {
          role: 'user',
          content: `${action.prompt}\n\nContext:\n${text.slice(0, 5000)}`,
        },
      ],
      { temperature: 0.35, maxOutputTokens: 1200 },
    );

    return result.text;
  }
}

export const codingCopilot = new CodingCopilotEngine();
