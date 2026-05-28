import type { AgentToolDefinition } from './types';
import { contextEngine } from '../context/ContextEngine';

export const summarizeNotificationsTool: AgentToolDefinition = {
  name: 'summarize_notifications',
  description: 'Summarize recent notifications',
  risk: 'low',
  requiresApproval: false,
  async execute() {
    const digest = contextEngine.getNotificationDigest();
    return {
      success: true,
      message: digest.summary,
      data: {
        pendingReplies: digest.pendingReplies.length,
        ignoredImportant: digest.ignoredImportant.length,
      },
    };
  },
};

export const draftReplyTool: AgentToolDefinition = {
  name: 'draft_reply',
  description: 'Draft a reply message for user approval',
  risk: 'high',
  requiresApproval: true,
  async execute(args) {
    const recipient = String(args.recipient ?? 'contact');
    const context = String(args.context ?? '');
    const draft = `Hi ${recipient},\n\nThanks for your message. ${context}\n\nBest,\nMe`;
    return {
      success: true,
      message: `Draft ready for ${recipient}`,
      data: { draft, recipient },
    };
  },
};
