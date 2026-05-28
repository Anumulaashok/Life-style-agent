import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { CloudAccountScreen } from '../screens/CloudAccountScreen';
import { PrivacyScreen } from '../screens/PrivacyScreen';
import { StoredMemoryScreen } from '../screens/StoredMemoryScreen';
import { PrivacyStackParamList } from './types';

const Stack = createNativeStackNavigator<PrivacyStackParamList>();

export function PrivacyStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="PrivacyMain" component={PrivacyScreen} />
      <Stack.Screen name="CloudAccount" component={CloudAccountScreen} />
      <Stack.Screen name="StoredMemory" component={StoredMemoryScreen} />
    </Stack.Navigator>
  );
}
