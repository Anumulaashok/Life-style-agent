import { BaseSpecialist } from './BaseSpecialist';

export class CommunicationAgent extends BaseSpecialist {
  readonly id = 'communication' as const;
  readonly name = 'Communication Agent';
  readonly description = 'Draft replies and summarize messages';

  async draftReply(recipient: string, context: string) {
    return this.runTool(
      'draft_reply',
      `Reply to ${recipient}`,
      `I drafted a reply to ${recipient}. Approve before sending?`,
      { recipient, context },
    );
  }

  async summarizeInbox() {
    return this.runTool(
      'summarize_notifications',
      'Notification summary',
      'Summarize important notifications',
      {},
    );
  }
}

export const communicationAgent = new CommunicationAgent();
