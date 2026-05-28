import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import { NeonButton } from '../components/ui/NeonButton';
import { conversationMemory } from '../ai/memory/ConversationMemoryManager';
import { formatActionKind } from '../memory/actionMemory/labels';
import { actionMemoryEngine } from '../memory/actionMemory/ActionMemoryEngine';
import type { ActionKind, UserAction } from '../memory/actionMemory/types';
import { smartMemoryGraph } from '../memory/SmartMemoryGraph';
import { useActionMemoryStore } from '../store/actionMemoryStore';
import { colors, radius, spacing, typography } from '../theme';

const FILTER_ALL = 'all' as const;

function formatWhen(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function EventRow({ item }: { item: UserAction }) {
  return (
    <View style={styles.eventRow}>
      <View style={styles.eventBadge}>
        <Text style={styles.eventKind}>{formatActionKind(item.kind)}</Text>
      </View>
      <View style={styles.eventBody}>
        <Text style={styles.eventLabel} numberOfLines={2}>
          {item.label}
        </Text>
        {item.detail ? (
          <Text style={styles.eventDetail} numberOfLines={2}>
            {item.detail}
          </Text>
        ) : null}
        <Text style={styles.eventTime}>{formatWhen(item.timestamp)}</Text>
      </View>
    </View>
  );
}

export function StoredMemoryScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const snapshot = useActionMemoryStore(s => s.snapshot);
  const refresh = useActionMemoryStore(s => s.refresh);
  const clearAll = useActionMemoryStore(s => s.clearAll);
  const [filter, setFilter] = useState<ActionKind | typeof FILTER_ALL>(
    FILTER_ALL,
  );
  const [showAiContext, setShowAiContext] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void conversationMemory.hydrate();
      refresh();
    }, [refresh]),
  );

  const stats = useMemo(() => actionMemoryEngine.getStats(), [snapshot]);
  const allEvents = useMemo(
    () => actionMemoryEngine.getAllEvents(),
    [snapshot],
  );
  const filteredEvents = useMemo(
    () =>
      filter === FILTER_ALL
        ? allEvents
        : allEvents.filter(e => e.kind === filter),
    [allEvents, filter],
  );

  const chatMessages = conversationMemory.getMessages();
  const graphNodes = smartMemoryGraph.getSnapshot().nodes;
  const aiContext = actionMemoryEngine.buildContextForAI(1200);

  const kindFilters = useMemo(() => {
    const kinds = Object.entries(stats.byKind)
      .filter(([, n]) => (n ?? 0) > 0)
      .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
      .map(([k]) => k as ActionKind);
    return kinds;
  }, [stats.byKind]);

  const confirmClear = () => {
    Alert.alert(
      'Clear activity memory?',
      'This removes all stored actions on this device. Chat history and the knowledge graph are not deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => void clearAll(),
        },
      ],
    );
  };

  const listHeader = (
    <View style={styles.headerBlock}>
      <Pressable onPress={() => navigation.goBack()} style={styles.back}>
        <Text style={styles.backText}>← Back</Text>
      </Pressable>
      <Text style={styles.title}>Stored memory</Text>
      <Text style={styles.subtitle}>
        Everything LifePilot has saved locally from your activity. Stored on
        this device only.
      </Text>

      <GlassCard glow style={styles.card}>
        <Text style={styles.sectionTitle}>Storage overview</Text>
        <View style={styles.statRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{stats.total}</Text>
            <Text style={styles.statLabel}>Actions saved</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{stats.maxCapacity}</Text>
            <Text style={styles.statLabel}>Max capacity</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{chatMessages.length}</Text>
            <Text style={styles.statLabel}>Chat messages</Text>
          </View>
        </View>
        <Text style={styles.storageKey}>
          Activity log key: {stats.storageKey}
        </Text>
        {stats.newestAt ? (
          <Text style={styles.muted}>
            Latest entry: {formatWhen(stats.newestAt)}
          </Text>
        ) : null}
      </GlassCard>

      {snapshot ? (
        <GlassCard style={styles.card}>
          <Text style={styles.sectionTitle}>Current summary</Text>
          <Text style={styles.summaryHeadline}>
            {snapshot.summary.headline}
          </Text>
          {snapshot.summary.bullets.map((b, i) => (
            <Text key={i} style={styles.bullet}>
              • {b}
            </Text>
          ))}
        </GlassCard>
      ) : null}

      <GlassCard style={styles.card}>
        <Pressable onPress={() => setShowAiContext(v => !v)}>
          <Text style={styles.sectionTitle}>
            What the AI sees {showAiContext ? '▾' : '▸'}
          </Text>
        </Pressable>
        {showAiContext ? (
          <Text style={styles.aiContext}>{aiContext}</Text>
        ) : (
          <Text style={styles.muted}>
            Tap to preview the activity context sent with chat messages.
          </Text>
        )}
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionTitle}>Other memory layers</Text>
        <Text style={styles.layerLine}>
          Knowledge graph: {graphNodes.length} nodes (apps, workflows, patterns)
        </Text>
        {graphNodes.slice(0, 5).map(n => (
          <Text key={n.id} style={styles.layerItem}>
            · {n.label}
            {n.description ? ` — ${n.description}` : ''}
          </Text>
        ))}
        {chatMessages.length > 0 ? (
          <>
            <Text style={[styles.layerLine, styles.layerGap]}>
              Recent chat (last 3)
            </Text>
            {chatMessages.slice(-3).map(m => (
              <Text key={m.id} style={styles.layerItem} numberOfLines={2}>
                · {m.role === 'user' ? 'You' : 'AI'}: {m.content.slice(0, 80)}
                {m.content.length > 80 ? '…' : ''}
              </Text>
            ))}
          </>
        ) : (
          <Text style={styles.muted}>No chat messages stored yet.</Text>
        )}
      </GlassCard>

      <Text style={styles.listTitle}>Activity log ({filteredEvents.length})</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filters}
        contentContainerStyle={styles.filtersContent}>
        <Pressable
          style={[styles.chip, filter === FILTER_ALL && styles.chipActive]}
          onPress={() => setFilter(FILTER_ALL)}>
          <Text
            style={[
              styles.chipText,
              filter === FILTER_ALL && styles.chipTextActive,
            ]}>
            All ({stats.total})
          </Text>
        </Pressable>
        {kindFilters.map(kind => (
          <Pressable
            key={kind}
            style={[styles.chip, filter === kind && styles.chipActive]}
            onPress={() => setFilter(kind)}>
            <Text
              style={[
                styles.chipText,
                filter === kind && styles.chipTextActive,
              ]}>
              {formatActionKind(kind)} ({stats.byKind[kind] ?? 0})
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {stats.total > 0 ? (
        <View style={styles.clearBtn}>
          <NeonButton
            label="Clear activity log"
            variant="ghost"
            onPress={confirmClear}
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <FlatList
      style={styles.screen}
      data={filteredEvents}
      keyExtractor={item => item.id}
      renderItem={({ item }) => <EventRow item={item} />}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={
        <Text style={styles.empty}>
          No actions stored yet. Use the app, switch apps, chat, or run tasks —
          activity will appear here.
        </Text>
      }
      contentContainerStyle={{
        paddingTop: insets.top,
        paddingBottom: insets.bottom + 80,
        paddingHorizontal: spacing.lg,
      }}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerBlock: {
    paddingTop: spacing.md,
  },
  back: {
    marginBottom: spacing.md,
  },
  backText: {
    color: colors.neonCyan,
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
    fontSize: 28,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  card: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.subtitle,
    color: colors.neonCyan,
    marginBottom: spacing.sm,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.neonPurple + '18',
  },
  statNum: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
  storageKey: {
    color: colors.textMuted,
    fontSize: 11,
    fontFamily: 'monospace',
    marginBottom: spacing.xs,
  },
  muted: {
    color: colors.textMuted,
    fontSize: 13,
  },
  summaryHeadline: {
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 15,
    marginBottom: spacing.sm,
  },
  bullet: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: 2,
  },
  aiContext: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    fontFamily: 'monospace',
  },
  layerLine: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  layerGap: {
    marginTop: spacing.md,
  },
  layerItem: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  listTitle: {
    ...typography.subtitle,
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  filters: {
    marginBottom: spacing.md,
    maxHeight: 44,
  },
  filtersContent: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginRight: spacing.sm,
  },
  chipActive: {
    borderColor: colors.neonCyan,
    backgroundColor: colors.neonCyan + '20',
  },
  chipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.neonCyan,
  },
  clearBtn: {
    marginBottom: spacing.lg,
  },
  eventRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  eventBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.neonPurple + '25',
    alignSelf: 'flex-start',
  },
  eventKind: {
    color: colors.neonPurple,
    fontSize: 10,
    fontWeight: '700',
  },
  eventBody: {
    flex: 1,
  },
  eventLabel: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  eventDetail: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  eventTime: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
  empty: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
});
