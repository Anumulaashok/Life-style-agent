import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ContextualShortcut } from '../overlay/contextualActions';
import { colors, radius, spacing, typography } from '../theme';
import { NeonButton } from '../components/ui/NeonButton';

interface OverlayMiniPanelProps {
  title: string;
  body: string;
  shortcuts?: ContextualShortcut[];
  onShortcut?: (prompt: string) => void;
  onOpenChat?: () => void;
  onDismiss?: () => void;
}

export function OverlayMiniPanel({
  title,
  body,
  shortcuts = [],
  onShortcut,
  onOpenChat,
  onDismiss,
}: OverlayMiniPanelProps) {
  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {onDismiss ? (
          <Pressable onPress={onDismiss} hitSlop={12}>
            <Text style={styles.close}>×</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.body}>{body}</Text>
      {shortcuts.slice(0, 3).map(s => (
        <Pressable
          key={`${s.id}-${s.label}`}
          style={styles.shortcut}
          onPress={() => onShortcut?.(s.prompt)}>
          <Text style={styles.shortcutText}>
            {s.emoji} {s.label}
          </Text>
        </Pressable>
      ))}
      {onOpenChat ? (
        <NeonButton label="Open full chat" onPress={onOpenChat} style={styles.btn} />
      ) : null}
      <Text style={styles.privacy}>🔒 Local OCR · Privacy guard on</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.backgroundElevated,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.neonPurple,
    padding: spacing.md,
    maxWidth: 300,
    shadowColor: colors.neonPurple,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.subtitle,
    color: colors.neonCyan,
    fontSize: 14,
  },
  close: {
    color: colors.textMuted,
    fontSize: 22,
    lineHeight: 22,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  shortcut: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(0,255,255,0.08)',
    marginBottom: spacing.xs,
  },
  shortcutText: {
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 13,
  },
  btn: {
    marginTop: spacing.sm,
  },
  privacy: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
    textTransform: 'none',
    letterSpacing: 0,
    fontSize: 10,
  },
});
