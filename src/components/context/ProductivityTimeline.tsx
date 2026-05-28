import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { TimelineEvent } from '../../context/types';
import { colors, radius, spacing, typography } from '../../theme';

interface ProductivityTimelineProps {
  events: TimelineEvent[];
}

export function ProductivityTimeline({ events }: ProductivityTimelineProps) {
  if (events.length === 0) {
    return (
      <Text style={styles.empty}>
        Timeline fills as LifePilot observes your app context.
      </Text>
    );
  }

  return (
    <View style={styles.list}>
      {events.slice(0, 12).map((event, index) => (
        <View key={event.id} style={styles.row}>
          <View style={styles.rail}>
            <View style={styles.dot} />
            {index < Math.min(events.length, 12) - 1 ? (
              <View style={styles.line} />
            ) : null}
          </View>
          <View style={styles.content}>
            <Text style={styles.time}>
              {new Date(event.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
            <Text style={styles.label}>{event.label}</Text>
            {event.detail ? (
              <Text style={styles.detail}>{event.detail}</Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  rail: {
    alignItems: 'center',
    width: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.neonCyan,
    marginTop: 4,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: colors.surfaceBorder,
    marginTop: 4,
  },
  content: {
    flex: 1,
    paddingBottom: spacing.md,
  },
  time: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
  },
  label: {
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 14,
  },
  detail: {
    ...typography.caption,
    color: colors.neonPurple,
    marginTop: 2,
    textTransform: 'none',
    letterSpacing: 0,
  },
  empty: {
    ...typography.body,
    color: colors.textMuted,
    fontSize: 13,
  },
});
