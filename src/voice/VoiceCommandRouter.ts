import { executionEngine } from '../execution/ExecutionEngine';
import { useAssistantStore } from '../store/assistantStore';
import { codingCopilot } from '../copilot/CodingCopilotEngine';

export interface VoiceCommandResult {
  handled: boolean;
  response?: string;
}

export class VoiceCommandRouter {
  async route(transcript: string): Promise<VoiceCommandResult> {
    const text = transcript.trim();
    const lower = text.toLowerCase();

    if (/start coding focus|coding focus mode/i.test(lower)) {
      await useAssistantStore.getState().runQuickActionById('focus_mode');
      return { handled: true, response: 'Coding focus mode started.' };
    }

    if (/summarize today'?s tasks|today'?s tasks/i.test(lower)) {
      await useAssistantStore.getState().sendMessage("Summarize today's tasks and priorities");
      return { handled: true, response: 'Summarizing your tasks.' };
    }

    if (/reply to (\w+)/i.test(lower)) {
      const name = lower.match(/reply to (\w+)/i)?.[1] ?? 'them';
      await useAssistantStore.getState().sendMessage(
        `Draft a polite reply to ${name}: ${text}`,
      );
      return { handled: true, response: `Drafting a reply to ${name}.` };
    }

    if (/prepare.*interview|plan for tomorrow/i.test(lower)) {
      const plan = await executionEngine.createPlan(text);
      await executionEngine.submitPlan(plan);
      return {
        handled: true,
        response: `Created a ${plan.steps.length}-step execution plan. Check Agents for approval.`,
      };
    }

    if (/explain (this )?error|stack trace/i.test(lower)) {
      const analysis = await codingCopilot.runAction('explain_error');
      return { handled: true, response: analysis };
    }

    if (/commit message/i.test(lower)) {
      const msg = await codingCopilot.runAction('commit_msg');
      return { handled: true, response: msg };
    }

    return { handled: false };
  }
}

export const voiceCommandRouter = new VoiceCommandRouter();
