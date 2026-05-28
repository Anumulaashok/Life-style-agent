export type IntegrationId =
  | 'slack'
  | 'gmail'
  | 'github'
  | 'jira'
  | 'notion'
  | 'google_calendar'
  | 'chrome'
  | 'spotify'
  | 'trello';

export interface IntegrationCapability {
  summarize: boolean;
  draft: boolean;
  automate: boolean;
  notify: boolean;
}

export interface IntegrationStatus {
  id: IntegrationId;
  name: string;
  icon: string;
  connected: boolean;
  capabilities: IntegrationCapability;
  lastSyncAt?: number;
}
