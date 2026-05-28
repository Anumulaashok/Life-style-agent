import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import { NeonButton } from '../components/ui/NeonButton';
import { env } from '../config/env';
import { useCloudStore } from '../store/cloudStore';
import { colors, spacing, typography } from '../theme';

export function CloudAccountScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const session = useCloudStore(s => s.session);
  const login = useCloudStore(s => s.login);
  const register = useCloudStore(s => s.register);
  const logout = useCloudStore(s => s.logout);
  const sync = useCloudStore(s => s.sync);
  const lastSyncAt = useCloudStore(s => s.lastSyncAt);
  const syncError = useCloudStore(s => s.syncError);
  const isSyncing = useCloudStore(s => s.isSyncing);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.xl,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: spacing.lg,
      }}>
      <Pressable onPress={() => navigation.goBack()}>
        <Text style={styles.back}>← Privacy</Text>
      </Pressable>
      <Text style={styles.badge}>CLOUD · MULTI-DEVICE</Text>
      <Text style={styles.title}>Account & Sync</Text>
      <Text style={styles.subtitle}>API: {env.cloudApiUrl}</Text>

      {session ? (
        <GlassCard glow style={styles.card}>
          <Text style={styles.label}>Signed in as {session.user.email}</Text>
          <Text style={styles.meta}>Tier: {session.user.tier}</Text>
          {lastSyncAt ? (
            <Text style={styles.meta}>
              Last sync: {new Date(lastSyncAt).toLocaleString()}
            </Text>
          ) : null}
          {syncError ? <Text style={styles.error}>{syncError}</Text> : null}
          <NeonButton
            label={isSyncing ? 'Syncing…' : 'Sync now'}
            onPress={() => void sync()}
          />
          <NeonButton label="Sign out" onPress={() => void logout()} />
        </GlassCard>
      ) : (
        <GlassCard style={styles.card}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <NeonButton label="Sign in" onPress={() => void login(email, password)} />
          <NeonButton
            label="Create account"
            onPress={() => void register(email, password)}
          />
        </GlassCard>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  back: { color: colors.neonCyan, marginBottom: spacing.sm, fontSize: 14 },
  badge: { ...typography.label, color: colors.neonPurple, marginBottom: spacing.sm },
  title: { ...typography.hero, color: colors.textPrimary, fontSize: 24 },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: spacing.lg,
  },
  card: { marginBottom: spacing.lg, gap: spacing.md },
  label: { color: colors.textPrimary, fontSize: 16 },
  meta: { color: colors.textSecondary, fontSize: 13 },
  error: { color: colors.warning },
  input: {
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 12,
    padding: spacing.md,
    color: colors.textPrimary,
  },
});
