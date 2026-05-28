import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ActionAuditScreen } from '../screens/ActionAuditScreen';
import { AgentsScreen } from '../screens/AgentsScreen';
import type { AgentsStackParamList } from './types';

const Stack = createNativeStackNavigator<AgentsStackParamList>();

export function AgentsStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AgentsMain" component={AgentsScreen} />
      <Stack.Screen name="ActionAudit" component={ActionAuditScreen} />
    </Stack.Navigator>
  );
}
