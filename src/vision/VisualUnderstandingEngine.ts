import { aiService } from '../services/ai/AIService';
import { screenshotOcrService } from '../ocr/ScreenshotOcrService';
import { accessibilityClient } from '../accessibility/AccessibilityAutomationClient';
import { ocrThrottle } from '../accessibility/AccessibilityEventThrottle';

export type ScreenSemanticType =
  | 'dashboard'
  | 'chat'
  | 'code'
  | 'error'
  | 'form'
  | 'article'
  | 'unknown';

export interface VisualUnderstandingResult {
  semanticType: ScreenSemanticType;
  summary: string;
  components: string[];
  alerts: string[];
  suggestedActions: string[];
  rawTextPreview: string;
}

export class VisualUnderstandingEngine {
  async analyzeScreen(options?: {
    ocrText?: string;
    includeUiTree?: boolean;
  }): Promise<VisualUnderstandingResult> {
    let text = options?.ocrText ?? (await screenshotOcrService.analyzeLatestCapture()) ?? '';
    const components: string[] = [];

    if (options?.includeUiTree && ocrThrottle.shouldRun()) {
      const tree = await accessibilityClient.getUiTree(true);
      if (tree.success && tree.nodes) {
        tree.nodes
          .filter(n => n.clickable || n.editable)
          .slice(0, 12)
          .forEach(n => {
            if (n.text) components.push(`${n.className}: ${n.text}`);
          });
        if (!text && tree.nodes.length > 0) {
          text = tree.nodes.map(n => n.text).filter(Boolean).join('\n').slice(0, 2000);
        }
      }
    }

    const semanticType = this.inferSemanticType(text, components);
    const alerts = this.detectAlerts(text);

    let summary = 'Screen captured for analysis.';
    try {
      const result = await aiService.generate(
        [
          {
            role: 'system',
            content:
              'Analyze mobile screen content. Return: 2-sentence summary, key UI elements, alerts, 3 suggested actions. Be concise.',
          },
          {
            role: 'user',
            content: `Type: ${semanticType}\nText:\n${text.slice(0, 3500)}\nUI:\n${components.join('\n')}`,
          },
        ],
        { temperature: 0.3, maxOutputTokens: 500 },
      );
      summary = result.text;
    } catch {
      summary = this.fallbackSummary(semanticType, text);
    }

    return {
      semanticType,
      summary,
      components,
      alerts,
      suggestedActions: this.suggestedForType(semanticType),
      rawTextPreview: text.slice(0, 400),
    };
  }

  private inferSemanticType(text: string, components: string[]): ScreenSemanticType {
    const lower = `${text}\n${components.join(' ')}`.toLowerCase();
    if (/exception|stack trace|error|failed build|gradle/i.test(lower)) return 'error';
    if (/dashboard|analytics|chart|metric|kpi/i.test(lower)) return 'dashboard';
    if (/pull request|commit|github|vscode|def |function /i.test(lower)) return 'code';
    if (/message|slack|reply|dm/i.test(lower)) return 'chat';
    if (/email|subject|inbox/i.test(lower)) return 'article';
    if (/password|login|sign in/i.test(lower)) return 'form';
    return 'unknown';
  }

  private detectAlerts(text: string): string[] {
    const alerts: string[] = [];
    if (/failed|error|critical|urgent/i.test(text)) {
      alerts.push('Possible error or urgent alert on screen');
    }
    if (/build failed|tests failed/i.test(text)) {
      alerts.push('Build/test failure detected');
    }
    return alerts;
  }

  private suggestedForType(type: ScreenSemanticType): string[] {
    switch (type) {
      case 'error':
        return ['Explain stack trace', 'Generate fix checklist', 'Create Jira bug task'];
      case 'dashboard':
        return ['Summarize metrics', 'Highlight anomalies', 'Export insights'];
      case 'code':
        return ['Explain code', 'Suggest commit message', 'Generate TODOs'];
      case 'chat':
        return ['Draft reply', 'Summarize thread', 'Extract action items'];
      default:
        return ['Summarize screen', 'Extract tasks', 'Save to notes'];
    }
  }

  private fallbackSummary(type: ScreenSemanticType, text: string): string {
    const preview = text.slice(0, 120).replace(/\s+/g, ' ');
    return `${type} screen detected. ${preview ? `Preview: ${preview}…` : 'Limited text available.'}`;
  }
}

export const visualUnderstanding = new VisualUnderstandingEngine();
