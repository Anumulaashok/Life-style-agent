import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import type { PrivacyStackParamList } from '../navigation/types';
import { contextBridge } from '../services/contextBridge';
import { overlayBridge } from '../services/overlayBridge';
import { useContextStore } from '../store/contextStore';
import { useOverlayStore } from '../store/overlayStore';
import { usePrivacyStore } from '../store/privacyStore';
import { colors, spacing, typography, radius } from '../theme';

function PermissionRow({
  label,
  enabled,
  onEnable,
}: {
  label: string;
  enabled: boolean;
  onEnable: () => void;
}) {
  return (
    <View style={styles.permRow}>
      <View style={styles.permText}>
        <Text style={styles.permLabel}>{label}</Text>
        <Text style={styles.permStatus}>
          {enabled ? 'Granted' : 'Not enabled'}
        </Text>
      </View>
      {!enabled ? (
        <Pressable style={styles.enableBtn} onPress={onEnable}>
          <Text style={styles.enableText}>Enable</Text>
        </Pressable>
      ) : (
        <Text style={styles.check}>✓</Text>
      )}
    </View>
  );
}

export function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<PrivacyStackParamList>>();
  const permissions = useContextStore(s => s.permissions);
  const refreshPermissions = useContextStore(s => s.refreshPermissions);

  const settings = usePrivacyStore();
  const update = usePrivacyStore(s => s.update);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.xl,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: spacing.lg,
      }}>
      <Text style={styles.title}>Privacy & Permissions</Text>
      <Text style={styles.subtitle}>
        All context analysis runs on-device. Nothing leaves your phone unless
        you chat with Gemini or enable cloud sync.
      </Text>

      <Pressable onPress={() => navigation.navigate('CloudAccount')}>
        <GlassCard glow style={styles.card}>
          <Text style={styles.sectionTitle}>Cloud account & sync</Text>
          <Text style={styles.cloudHint}>
            Multi-device memory · encrypted sync · Web dashboard ready
          </Text>
          <Text style={styles.cloudLink}>Manage account →</Text>
        </GlassCard>
      </Pressable>

      <Pressable onPress={() => navigation.navigate('StoredMemory')}>
        <GlassCard glow style={styles.card}>
          <Text style={styles.sectionTitle}>Stored memory</Text>
          <Text style={styles.cloudHint}>
            Browse every action LifePilot saved · chat snippets · knowledge graph
          </Text>
          <Text style={styles.cloudLink}>View stored memory →</Text>
        </GlassCard>
      </Pressable>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Android permissions</Text>
        <PermissionRow
          label="Notification listener"
          enabled={permissions.notificationListener}
          onEnable={() => {
            contextBridge.openNotificationListenerSettings();
            setTimeout(() => refreshPermissions(), 1500);
          }}
        />
        <PermissionRow
          label="Accessibility service"
          enabled={permissions.accessibility}
          onEnable={() => {
            contextBridge.openAccessibilitySettings();
            setTimeout(() => refreshPermissions(), 1500);
          }}
        />
        <PermissionRow
          label="Usage access"
          enabled={permissions.usageStats}
          onEnable={() => {
            contextBridge.openUsageAccessSettings();
            setTimeout(() => refreshPermissions(), 1500);
          }}
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Privacy toggles</Text>
        <ToggleRow
          label="Context monitoring"
          value={settings.monitoringEnabled}
          onChange={v => update({ monitoringEnabled: v })}
        />
        <ToggleRow
          label="Local-only processing"
          value={settings.localOnlyProcessing}
          onChange={v => update({ localOnlyProcessing: v })}
        />
        <ToggleRow
          label="Notification intelligence"
          value={settings.notificationAnalysis}
          onChange={v => update({ notificationAnalysis: v })}
        />
        <ToggleRow
          label="Accessibility context"
          value={settings.accessibilityContext}
          onChange={v => update({ accessibilityContext: v })}
        />
        <ToggleRow
          label="App usage tracking"
          value={settings.usageTracking}
          onChange={v => update({ usageTracking: v })}
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>System overlay (Step 7)</Text>
        <OverlayPermissionRow />
        <BatteryOptimizationRow />
        <OverlayAlwaysOnRow />
        <Text style={styles.hint}>
          Tap holographic companion for quick actions · long-press voice ·
          double-tap analyze. The overlay
          auto-hides on banking and sensitive apps listed below (not a permanent
          block).
        </Text>
      </GlassCard>

      <GlassCard>
        <Text style={styles.sectionTitle}>Sensitive apps (redacted)</Text>
        <Text style={styles.hint}>
          {settings.sensitivePackages.join(', ')}
        </Text>
        <Text style={styles.hint}>
          Notification content from these apps is hidden locally.
        </Text>
      </GlassCard>
    </ScrollView>
  );
}

function BatteryOptimizationRow() {
  const [ignored, setIgnored] = useState(true);

  useEffect(() => {
    void overlayBridge.isBatteryOptimizationIgnored().then(setIgnored);
  }, []);

  return (
    <PermissionRow
      label="Battery optimization exempt"
      enabled={ignored}
      onEnable={async () => {
        await overlayBridge.requestBatteryOptimizationExemption();
        setTimeout(() => {
          void overlayBridge.isBatteryOptimizationIgnored().then(setIgnored);
        }, 1500);
      }}
    />
  );
}

function OverlayAlwaysOnRow() {
  const alwaysOn = useOverlayStore(s => s.alwaysOn);
  const setAlwaysOn = useOverlayStore(s => s.setAlwaysOn);

  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>Keep overlay always visible</Text>
      <Switch
        value={alwaysOn}
        onValueChange={v => {
          void setAlwaysOn(v);
        }}
        trackColor={{ false: colors.surfaceBorder, true: colors.neonCyan }}
        thumbColor={colors.textPrimary}
      />
    </View>
  );
}

function OverlayPermissionRow() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    void overlayBridge.canDrawOverlays().then(setEnabled);
  }, []);

  return (
    <PermissionRow
      label="Display over other apps"
      enabled={enabled}
      onEnable={async () => {
        const ok = await overlayBridge.canDrawOverlays();
        if (!ok) {
          await overlayBridge.requestOverlayPermission();
        } else {
          setEnabled(true);
        }
      }}
    />
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.surfaceBorder, true: colors.neonCyan }}
        thumbColor={colors.textPrimary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  title: {
    ...typography.hero,
    color: colors.textPrimary,
    fontSize: 24,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: spacing.xl,
  },
  card: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.subtitle,
    color: colors.neonCyan,
    marginBottom: spacing.md,
  },
  cloudHint: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  cloudLink: {
    color: colors.neonPurple,
    fontWeight: '700',
    fontSize: 14,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  permText: {
    flex: 1,
  },
  permLabel: {
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 14,
  },
  permStatus: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
  },
  enableBtn: {
    backgroundColor: colors.neonCyan,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
  },
  enableText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 12,
  },
  check: {
    color: colors.neonGreen,
    fontSize: 18,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  toggleLabel: {
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 14,
    flex: 1,
    paddingRight: spacing.md,
  },
  hint: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
    marginTop: spacing.xs,
  },
});
