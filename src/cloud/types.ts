export interface CloudUser {
  id: string;
  email: string;
  tier: string;
  displayName?: string;
}

export interface AuthSession {
  token: string;
  user: CloudUser;
  expiresAt: number;
}

export interface SyncSnapshot {
  version: number;
  payload: {
    tasks?: unknown[];
    workflows?: unknown[];
    memory?: unknown;
    goals?: unknown[];
    productivityState?: unknown;
  };
  pulledAt: number;
}

export interface CloudEventMessage {
  type: string;
  event?: unknown;
}
