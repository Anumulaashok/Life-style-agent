import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTaskStore, type AITask } from '../store/taskStore';
import { advancedMemoryGraph } from '../memory/AdvancedMemoryGraph';
import { cloudApi } from './CloudApiClient';
import type { SyncSnapshot } from './types';

const LAST_SYNC_KEY = '@lifepilot/last-cloud-sync';
const LOCAL_VERSION_KEY = '@lifepilot/local-sync-version';

export class CloudSyncEngine {
  private syncing = false;

  async syncPush(): Promise<number | null> {
    if (!cloudApi.isConfigured || this.syncing) return null;
    this.syncing = true;

    try {
      const tasks = useTaskStore.getState().tasks;
      const memory = advancedMemoryGraph.getSnapshot();
      const version = await cloudApi.pushSync({
        tasks,
        memory,
        productivityState: { syncedAt: Date.now() },
      });
      await AsyncStorage.setItem(LOCAL_VERSION_KEY, String(version));
      await AsyncStorage.setItem(LAST_SYNC_KEY, String(Date.now()));
      return version;
    } finally {
      this.syncing = false;
    }
  }

  async syncPull(): Promise<SyncSnapshot | null> {
    if (!cloudApi.isConfigured) return null;
    const remote = await cloudApi.pullSync();
    if (!remote?.payload?.tasks) return remote;

    const tasks = remote.payload.tasks as AITask[];
    if (Array.isArray(tasks) && tasks.length > 0) {
      useTaskStore.setState({ tasks });
    }

    await AsyncStorage.setItem(LAST_SYNC_KEY, String(Date.now()));
    return remote;
  }

  async fullSync(): Promise<void> {
    await this.syncPull();
    await this.syncPush();
  }

  async getLastSyncAt(): Promise<number | null> {
    const raw = await AsyncStorage.getItem(LAST_SYNC_KEY);
    return raw ? Number(raw) : null;
  }
}

export const cloudSyncEngine = new CloudSyncEngine();
