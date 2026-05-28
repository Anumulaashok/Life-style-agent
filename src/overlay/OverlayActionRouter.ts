import type { QuickActionId } from '../ai/prompts/quickActions';
import { actionMemoryEngine } from '../memory/actionMemory/ActionMemoryEngine';
import { screenshotOcrService } from '../ocr/ScreenshotOcrService';
import { visualUnderstanding } from '../vision/VisualUnderstandingEngine';
import { voiceService } from '../services/voice/VoiceService';
import { useAssistantStore } from '../store/assistantStore';
import { useLifeOSStore } from '../store/lifeOSStore';
import { RADIAL_ACTIONS } from './radialActions';
import type { OverlayActionId } from './types';

export async function routeOverlayAction(actionId: OverlayActionId): Promise<void> {
  const store = useAssistantStore.getState();
  const def = RADIAL_ACTIONS.find(a => a.id === actionId);
  actionMemoryEngine.capture('overlay', def?.label ?? actionId, actionId);

  store.expandPanel();

  switch (actionId) {
    case 'ai_chat':
      return;

    case 'voice':
      await voiceService.startSession({ wakeWordEnabled: true });
      store.setStatus('listening');
      store.expandPanel();
      return;

    case 'focus':
      await store.runQuickActionById('focus_mode' as QuickActionId);
      return;

    case 'plan_day':
      useLifeOSStore.getState().generatePlan();
      await store.runQuickActionById('plan_day' as QuickActionId);
      return;

    case 'summarize_notifications':
      await store.sendMessage(
        def?.prompt ?? 'Summarize my notifications and highlight urgent items',
      );
      return;

    case 'screenshot_analyze': {
      const text = await screenshotOcrService.analyzeLatestCapture();
      const visual = await visualUnderstanding.analyzeScreen({
        ocrText: text ?? undefined,
        includeUiTree: true,
      });
      await store.sendMessage(
        text
          ? `Visual analysis (${visual.semanticType}):\n${visual.summary}\n\nAlerts: ${visual.alerts.join(', ') || 'none'}\n\nOCR:\n${text.slice(0, 3000)}`
          : 'Capture a screenshot first, then I can analyze it with OCR + UI understanding.',
      );
      return;
    }

    case 'coding':
      await store.sendMessage(def?.prompt ?? 'Help with my current coding context');
      return;

    case 'memory':
      await store.sendMessage(def?.prompt ?? 'Recall my goals and habits');
      return;

    case 'notes':
      await store.sendMessage(def?.prompt ?? 'Capture a quick note');
      return;

    case 'quick_task':
      await store.sendMessage(
        def?.prompt ?? 'Create a prioritized task from my request',
      );
      return;

    case 'summarize':
    case 'explain':
    case 'reply':
    case 'translate':
    case 'remind_later':
    case 'roast':
      await store.sendMessage(def?.prompt ?? `Help me with: ${actionId}`);
      return;

    default:
      if (def?.prompt) {
        await store.sendMessage(def.prompt);
      }
  }
}
