import type { NavigatorScreenParams } from '@react-navigation/native';

export type RootTabParamList = {
  Home: undefined;
  Dashboard: undefined;
  Agents: NavigatorScreenParams<AgentsStackParamList>;
  Marketplace: undefined;
  Tasks: undefined;
  Insights: undefined;
  Privacy: NavigatorScreenParams<PrivacyStackParamList>;
};

export type AgentsStackParamList = {
  AgentsMain: undefined;
  ActionAudit: undefined;
};

export type PrivacyStackParamList = {
  PrivacyMain: undefined;
  CloudAccount: undefined;
  StoredMemory: undefined;
};
