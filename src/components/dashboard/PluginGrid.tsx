import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PluginDefinition } from '../../plugins/types';
import { colors, radius, spacing, typography } from '../../theme';

interface PluginGridProps {
  plugins: PluginDefinition[];
  onToggle: (id: PluginDefinition['id'], enabled: boolean) => void;
}

export function PluginGrid({ plugins, onToggle }: PluginGridProps) {
  return (
    <View style={styles.grid}>
      {plugins.map(p => (
        <Pressable
          key={p.id}
          style={[styles.tile, p.enabled && styles.tileOn]}
          onPress={() => onToggle(p.id, !p.enabled)}>
          <Text style={styles.icon}>{p.icon}</Text>
          <Text style={styles.name}>{p.name}</Text>
          <Text style={styles.status}>{p.enabled ? 'On' : 'Off'}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tile: {
    width: '30%',
    minWidth: 96,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    alignItems: 'center',
  },
  tileOn: {
    borderColor: colors.neonGreen,
    backgroundColor: colors.neonGreen + '12',
  },
  icon: { fontSize: 22 },
  name: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  status: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
});
