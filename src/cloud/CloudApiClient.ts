import { env } from '../config/env';
import type { AuthSession, CloudEventMessage, SyncSnapshot } from './types';

class CloudApiClient {
  private baseUrl = env.cloudApiUrl.replace(/\/$/, '');
  private token: string | null = null;

  setToken(token: string | null): void {
    this.token = token;
  }

  get isConfigured(): boolean {
    return this.baseUrl.length > 0 && !this.baseUrl.includes('localhost-disabled');
  }

  private async request<T>(
    path: string,
    options: RequestInit = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;

    const res = await fetch(`${this.baseUrl}${path}`, { ...options, headers });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(err || `HTTP ${res.status}`);
    }
    return res.json() as Promise<T>;
  }

  async register(email: string, password: string, displayName?: string): Promise<AuthSession> {
    const data = await this.request<{ user: AuthSession['user']; token: string }>(
      '/v1/auth/register',
      { method: 'POST', body: JSON.stringify({ email, password, displayName }) },
    );
    this.token = data.token;
    return {
      token: data.token,
      user: data.user,
      expiresAt: Date.now() + 30 * 86_400_000,
    };
  }

  async login(email: string, password: string): Promise<AuthSession> {
    const data = await this.request<{ user: AuthSession['user']; token: string }>(
      '/v1/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
    );
    this.token = data.token;
    return {
      token: data.token,
      user: data.user,
      expiresAt: Date.now() + 30 * 86_400_000,
    };
  }

  async pushSync(payload: SyncSnapshot['payload'], deviceId?: string): Promise<number> {
    const data = await this.request<{ version: number }>('/v1/sync/push', {
      method: 'POST',
      body: JSON.stringify({ payload, deviceId }),
    });
    return data.version;
  }

  async pullSync(): Promise<SyncSnapshot | null> {
    const data = await this.request<{ version: number; payload: SyncSnapshot['payload'] | null }>(
      '/v1/sync/pull',
    );
    if (!data.payload) return null;
    return { version: data.version, payload: data.payload, pulledAt: Date.now() };
  }

  async searchMemory(query: string): Promise<Array<{ id: string; text: string }>> {
    const data = await this.request<{ results: Array<{ id: string; text: string }> }>(
      '/v1/sync/memory/search',
      { method: 'POST', body: JSON.stringify({ query }) },
    );
    return data.results;
  }

  async runAgent(input: string, async = false): Promise<unknown> {
    return this.request('/v1/agents/run', {
      method: 'POST',
      body: JSON.stringify({ input, async }),
    });
  }

  connectWebSocket(onMessage: (msg: CloudEventMessage) => void): WebSocket | null {
    if (!this.token || !this.isConfigured) return null;
    const wsUrl = this.baseUrl.replace(/^http/, 'ws') + `/ws?token=${encodeURIComponent(this.token)}`;
    const ws = new WebSocket(wsUrl);
    ws.onmessage = ev => {
      try {
        onMessage(JSON.parse(String(ev.data)) as CloudEventMessage);
      } catch {
        // ignore
      }
    };
    return ws;
  }

  async getMarketplacePacks(): Promise<unknown[]> {
    const data = await this.request<{ packs: unknown[] }>('/v1/marketplace/packs');
    return data.packs;
  }
}

export const cloudApi = new CloudApiClient();
