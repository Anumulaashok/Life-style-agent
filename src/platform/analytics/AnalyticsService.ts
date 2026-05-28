type AnalyticsEvent =
  | 'app_open'
  | 'chat_message'
  | 'voice_session'
  | 'workflow_started'
  | 'action_approved'
  | 'plan_generated'
  | 'dashboard_view'
  | 'mode_changed';

interface AnalyticsPayload {
  [key: string]: string | number | boolean | undefined;
}

import { env } from '../../config/env';

class AnalyticsService {
  private enabled = env.analyticsEnabled;
  private buffer: { event: AnalyticsEvent; payload: AnalyticsPayload; ts: number }[] =
    [];

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  track(event: AnalyticsEvent, payload: AnalyticsPayload = {}): void {
    if (!this.enabled) return;
    this.buffer.push({ event, payload, ts: Date.now() });
    if (this.buffer.length > 200) {
      this.buffer = this.buffer.slice(-100);
    }
    if (__DEV__) {
      console.log(`[Analytics] ${event}`, payload);
    }
  }

  getRecentEvents(limit = 20) {
    return this.buffer.slice(-limit);
  }

  flush(): AnalyticsPayload[] {
    const events = this.buffer.map(e => ({
      event: e.event,
      ...e.payload,
      ts: e.ts,
    }));
    this.buffer = [];
    return events;
  }
}

export const analytics = new AnalyticsService();
