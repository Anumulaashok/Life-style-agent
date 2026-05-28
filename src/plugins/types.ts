export type PluginId =
  | 'slack'
  | 'gmail'
  | 'github'
  | 'jira'
  | 'notion'
  | 'google_calendar';

export interface PluginDefinition {
  id: PluginId;
  name: string;
  description: string;
  icon: string;
  enabled: boolean;
  configured: boolean;
  tools: string[];
}

export interface PluginTool {
  name: string;
  description: string;
  pluginId: PluginId;
  requiresApproval: boolean;
}
