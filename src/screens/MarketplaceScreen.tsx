import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import { NeonButton } from '../components/ui/NeonButton';
import { marketplaceService } from '../marketplace/MarketplaceService';
import type { WorkflowPack } from '../marketplace/types';
import { integrationHub } from '../integrations/IntegrationHub';
import type { IntegrationStatus } from '../integrations/types';
import { colors, radius, spacing, typography } from '../theme';

export function MarketplaceScreen() {
  const insets = useSafeAreaInsets();
  const [packs, setPacks] = useState<WorkflowPack[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    await marketplaceService.hydrate();
    await integrationHub.hydrate();
    setPacks(await marketplaceService.getPacks());
    setIntegrations(integrationHub.list());
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const install = async (packId: string) => {
    try {
      setError(null);
      await marketplaceService.installPack(packId);
      setPacks(await marketplaceService.getPacks());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Install failed');
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.xl,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: spacing.lg,
      }}>
      <Text style={styles.badge}>STEP 10 · MARKETPLACE</Text>
      <Text style={styles.title}>Workflow Marketplace</Text>
      <Text style={styles.subtitle}>Install packs · connect integrations</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <GlassCard glow style={styles.card}>
        <Text style={styles.section}>Workflow packs</Text>
        {packs.map(pack => (
          <View key={pack.id} style={styles.packRow}>
            <Text style={styles.packEmoji}>{pack.emoji}</Text>
            <View style={styles.packBody}>
              <Text style={styles.packName}>{pack.name}</Text>
              <Text style={styles.packDesc}>{pack.description}</Text>
              <Text style={styles.packMeta}>
                {pack.price === 0 ? 'Free' : `$${pack.price}`} · {pack.installs} installs
              </Text>
            </View>
            <Pressable
              style={[styles.installBtn, pack.installed && styles.installedBtn]}
              onPress={() => !pack.installed && void install(pack.id)}>
              <Text style={styles.installText}>
                {pack.installed ? '✓' : 'Get'}
              </Text>
            </Pressable>
          </View>
        ))}
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.section}>Integrations</Text>
        {integrations.map(int => (
          <Pressable
            key={int.id}
            style={styles.intRow}
            onPress={() =>
              void (int.connected
                ? integrationHub.disconnect(int.id)
                : integrationHub.connect(int.id)
              ).then(() => setIntegrations(integrationHub.list()))
            }>
            <Text style={styles.intIcon}>{int.icon}</Text>
            <Text style={styles.intName}>{int.name}</Text>
            <Text style={int.connected ? styles.on : styles.off}>
              {int.connected ? 'Connected' : 'Connect'}
            </Text>
          </Pressable>
        ))}
      </GlassCard>

      <NeonButton label="Refresh catalog" onPress={() => void load()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  badge: { ...typography.label, color: colors.neonPink, marginBottom: spacing.sm },
  title: { ...typography.hero, color: colors.textPrimary, fontSize: 24 },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: spacing.lg,
  },
  error: { color: colors.warning, marginBottom: spacing.md },
  card: { marginBottom: spacing.lg },
  section: {
    ...typography.subtitle,
    color: colors.neonCyan,
    marginBottom: spacing.md,
  },
  packRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  packEmoji: { fontSize: 28 },
  packBody: { flex: 1 },
  packName: { color: colors.textPrimary, fontWeight: '700', fontSize: 15 },
  packDesc: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  packMeta: { color: colors.neonGreen, fontSize: 11, marginTop: 4 },
  installBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.neonCyan,
  },
  installedBtn: { borderColor: colors.neonGreen, backgroundColor: colors.neonGreen + '22' },
  installText: { color: colors.neonCyan, fontWeight: '700' },
  intRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  intIcon: { fontSize: 20 },
  intName: { flex: 1, color: colors.textPrimary, fontSize: 14 },
  on: { color: colors.neonGreen, fontSize: 12 },
  off: { color: colors.textMuted, fontSize: 12 },
});
