import React from 'react';
import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  NavigationContainer,
  DefaultTheme,
  type NavigationState,
} from '@react-navigation/native';
import { useCallback } from 'react';

import { actionMemoryEngine } from '../memory/actionMemory/ActionMemoryEngine';

import { AgentsStackNavigator } from './AgentsStackNavigator';
import { DashboardScreen } from '../screens/DashboardScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { InsightsScreen } from '../screens/InsightsScreen';
import { MarketplaceScreen } from '../screens/MarketplaceScreen';
import { PrivacyStackNavigator } from './PrivacyStackNavigator';
import { TasksScreen } from '../screens/TasksScreen';
import { colors } from '../theme';
import { RootTabParamList } from './types';

const Tab = createBottomTabNavigator<RootTabParamList>();

const navTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.neonCyan,
    background: colors.background,
    card: colors.backgroundElevated,
    text: colors.textPrimary,
    border: colors.surfaceBorder,
    notification: colors.neonPink,
  },
};

function getActiveRouteName(state: NavigationState | undefined): string | null {
  if (!state) return null;
  const route = state.routes[state.index ?? 0];
  if (route.state) {
    return getActiveRouteName(route.state as NavigationState);
  }
  return route.name;
}

export function RootNavigator() {
  const onNavChange = useCallback((state: NavigationState | undefined) => {
    const name = getActiveRouteName(state);
    if (name) {
      actionMemoryEngine.capture('screen_view', name);
    }
  }, []);

  return (
    <NavigationContainer theme={navTheme} onStateChange={onNavChange}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: colors.neonCyan,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarLabelStyle: styles.tabLabel,
        }}>
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{ tabBarLabel: 'Home', tabBarIcon: () => null }}
        />
        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{ tabBarLabel: 'Dashboard', tabBarIcon: () => null }}
        />
        <Tab.Screen
          name="Agents"
          component={AgentsStackNavigator}
          options={{ tabBarLabel: 'Agents', tabBarIcon: () => null }}
        />
        <Tab.Screen
          name="Marketplace"
          component={MarketplaceScreen}
          options={{ tabBarLabel: 'Store', tabBarIcon: () => null }}
        />
        <Tab.Screen
          name="Tasks"
          component={TasksScreen}
          options={{ tabBarLabel: 'Tasks', tabBarIcon: () => null }}
        />
        <Tab.Screen
          name="Insights"
          component={InsightsScreen}
          options={{ tabBarLabel: 'Insights', tabBarIcon: () => null }}
        />
        <Tab.Screen
          name="Privacy"
          component={PrivacyStackNavigator}
          options={{ tabBarLabel: 'Privacy', tabBarIcon: () => null }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.backgroundElevated,
    borderTopColor: colors.surfaceBorder,
    borderTopWidth: 1,
    height: 64,
    paddingBottom: 8,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
});
