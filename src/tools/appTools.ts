import { Linking, Platform } from 'react-native';

import type { AgentToolDefinition } from './types';

export const openAppTool: AgentToolDefinition = {
  name: 'open_app',
  description: 'Open an app by package name or URL scheme',
  risk: 'medium',
  requiresApproval: true,
  async execute(args) {
    const target = String(args.packageName ?? args.url ?? '');
    if (!target) {
      return { success: false, message: 'No app target provided' };
    }

    if (Platform.OS === 'android' && target.includes('.')) {
      const url = `intent://#Intent;package=${target};end`;
      const can = await Linking.canOpenURL(url);
      if (can) {
        await Linking.openURL(url);
        return { success: true, message: `Opening ${target}` };
      }
    }

    const canOpen = await Linking.canOpenURL(target);
    if (canOpen) {
      await Linking.openURL(target);
      return { success: true, message: `Opened ${target}` };
    }

    return { success: false, message: `Cannot open ${target}` };
  },
};
