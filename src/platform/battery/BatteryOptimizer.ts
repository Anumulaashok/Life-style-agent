import { AppState, type AppStateStatus } from 'react-native';

export type PowerProfile = 'performance' | 'balanced' | 'battery_saver';

class BatteryOptimizer {
  private profile: PowerProfile = 'balanced';
  private appState: AppStateStatus = 'active';

  constructor() {
    AppState.addEventListener('change', state => {
      this.appState = state;
      if (state === 'background' && this.profile !== 'performance') {
        this.profile = 'battery_saver';
      }
    });
  }

  setProfile(profile: PowerProfile): void {
    this.profile = profile;
  }

  getProfile(): PowerProfile {
    return this.profile;
  }

  getContextPollIntervalMs(): number {
    switch (this.profile) {
      case 'performance':
        return 15_000;
      case 'battery_saver':
        return 120_000;
      default:
        return this.appState === 'background' ? 90_000 : 45_000;
    }
  }

  shouldRunHeavyAnalysis(): boolean {
    return this.profile !== 'battery_saver' && this.appState === 'active';
  }

  shouldEnableProactivePolling(): boolean {
    return this.profile !== 'battery_saver';
  }
}

export const batteryOptimizer = new BatteryOptimizer();
