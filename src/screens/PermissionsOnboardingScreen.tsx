import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassCard } from '../components/ui/GlassCard';
import { NeonButton } from '../components/ui/NeonButton';
import {
  countGranted,
  gatherPermissionState,
  isStepGranted,
  PERMISSION_STEPS,
  type PermissionCheckState,
  requestPermissionStep,
  requiredStepsMet,
} from '../permissions/permissionSetup';
import { useOverlayStore } from '../store/overlayStore';
import { useContextStore } from '../store/contextStore';
import { colors, radius, spacing, typography } from '../theme';

interface PermissionsOnboardingScreenProps {
  onComplete?: () => void;
}

export function PermissionsOnboardingScreen({
  onComplete,
}: PermissionsOnboardingScreenProps) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [checkState, setCheckState] = useState<PermissionCheckState | null>(null);
  const finishingRef = useRef(false);
  const stepRef = useRef(0);

  const completeOnboarding = useOverlayStore(s => s.completeOnboarding);
  const enableSystemOverlay = useOverlayStore(s => s.enableSystemOverlay);
  const setAlwaysOn = useOverlayStore(s => s.setAlwaysOn);
  const onboardingComplete = useOverlayStore(s => s.onboardingComplete);
  const refreshPermissions = useContextStore(s => s.refreshPermissions);
  const startContext = useContextStore(s => s.start);

  const steps =
    Platform.OS === 'android' ? PERMISSION_STEPS : PERMISSION_STEPS.slice(0, 0);

  stepRef.current = step;

  const refreshAll = useCallback(async () => {
    const state = await gatherPermissionState();
    setCheckState(state);
    await refreshPermissions();
    return state;
  }, [refreshPermissions]);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      void completeOnboarding().then(() => onComplete?.());
      return;
    }
    void refreshAll();
  }, [completeOnboarding, onComplete, refreshAll]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const sub = AppState.addEventListener('change', next => {
      if (next !== 'active' || finishingRef.current || onboardingComplete) return;

      void refreshAll().then(state => {
        const current = steps[stepRef.current];
        if (current && isStepGranted(current.id, state)) {
          if (stepRef.current < steps.length - 1) {
            setStep(stepRef.current + 1);
          }
        }
      });
    });

    return () => sub.remove();
  }, [onboardingComplete, refreshAll, steps]);

  const finishSetup = useCallback(async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    try {
      const state = await refreshAll();
      if (state.overlay) {
        await enableSystemOverlay();
        await setAlwaysOn(true);
      }
      await completeOnboarding();
      if (
        state.context.accessibility ||
        state.context.usageStats
      ) {
        await startContext();
      }
      onComplete?.();
    } finally {
      finishingRef.current = false;
    }
  }, [
    completeOnboarding,
    enableSystemOverlay,
    onComplete,
    refreshAll,
    setAlwaysOn,
    startContext,
  ]);

  const openCurrentSettings = useCallback(async () => {
    const current = steps[step];
    if (!current) return;
    await requestPermissionStep(current.id);
  }, [step, steps]);

  const handleContinue = useCallback(async () => {
    const current = steps[step];
    if (!current) return;

    await requestPermissionStep(current.id);
    const state = await refreshAll();

    if (!isStepGranted(current.id, state)) {
      return;
    }

    if (step < steps.length - 1) {
      setStep(step + 1);
      return;
    }

    await finishSetup();
  }, [finishSetup, refreshAll, step, steps]);

  const handleSkip = useCallback(async () => {
    await finishSetup();
  }, [finishSetup]);

  if (onboardingComplete || Platform.OS !== 'android') {
    return null;
  }

  const current = steps[step];
  const grantedCount = checkState ? countGranted(steps, checkState) : 0;
  const canFinish = checkState ? requiredStepsMet(steps, checkState) : false;
  const currentGranted =
    checkState && current ? isStepGranted(current.id, checkState) : false;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.xl,
        paddingBottom: insets.bottom + spacing.xl,
        paddingHorizontal: spacing.lg,
      }}>
      <Text style={styles.badge}>FIRST LAUNCH · PERMISSIONS</Text>
      <Text style={styles.title}>Enable LifePilot AI</Text>
      <Text style={styles.subtitle}>
        Grant permissions so your assistant can see context, automate, and float
        over other apps. All analysis stays on your device.
      </Text>

      <GlassCard style={styles.progressCard}>
        <Text style={styles.progressText}>
          {grantedCount} of {steps.length} granted
          {canFinish ? ' · Ready to go' : ''}
        </Text>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${(grantedCount / steps.length) * 100}%` },
            ]}
          />
        </View>
      </GlassCard>

      <GlassCard glow style={styles.card}>
        {current ? (
          <>
            <Text style={styles.stepLabel}>
              Step {step + 1} of {steps.length}
            </Text>
            <Text style={styles.stepEmoji}>{current.emoji}</Text>
            <Text style={styles.stepTitle}>{current.title}</Text>
            <Text style={styles.stepBody}>{current.body}</Text>
            {current.required ? (
              <Text style={styles.requiredTag}>Required</Text>
            ) : (
              <Text style={styles.optionalTag}>Recommended</Text>
            )}
            <Text style={styles.status}>
              {currentGranted ? '✓ Granted' : 'Tap below to open system settings'}
            </Text>
          </>
        ) : null}
      </GlassCard>

      <View style={styles.list}>
        {steps.map((s, i) => {
          const ok = checkState ? isStepGranted(s.id, checkState) : false;
          return (
            <Pressable
              key={s.id}
              style={[styles.listRow, i === step && styles.listRowActive]}
              onPress={() => setStep(i)}>
              <Text style={styles.listIcon}>{ok ? '✓' : '○'}</Text>
              <Text style={[styles.listLabel, ok && styles.listLabelOk]}>
                {s.title}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <NeonButton
        label={
          currentGranted && step < steps.length - 1
            ? 'Next'
            : currentGranted && step === steps.length - 1
              ? 'Finish setup'
              : 'Open settings & continue'
        }
        onPress={() => void handleContinue()}
      />
      {canFinish ? (
        <NeonButton
          label="Finish setup"
          onPress={() => void finishSetup()}
          style={styles.secondaryBtn}
        />
      ) : null}
      <NeonButton
        label="Skip for now"
        variant="ghost"
        onPress={() => void handleSkip()}
        style={styles.skip}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  badge: { ...typography.label, color: colors.neonPurple, marginBottom: spacing.sm },
  title: { ...typography.hero, color: colors.textPrimary, fontSize: 24 },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
    marginBottom: spacing.lg,
    marginTop: spacing.xs,
  },
  progressCard: { marginBottom: spacing.md },
  progressText: { color: colors.textSecondary, fontSize: 13, marginBottom: spacing.sm },
  progressBar: {
    height: 6,
    backgroundColor: colors.surfaceBorder,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.neonCyan,
    borderRadius: radius.full,
  },
  card: { marginBottom: spacing.lg },
  stepLabel: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'none',
    letterSpacing: 0,
  },
  stepEmoji: { fontSize: 32, marginTop: spacing.sm },
  stepTitle: {
    ...typography.title,
    color: colors.neonCyan,
    marginTop: spacing.xs,
    fontSize: 18,
  },
  stepBody: {
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 14,
    marginTop: spacing.md,
  },
  requiredTag: {
    color: colors.neonPink,
    fontSize: 11,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  optionalTag: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: spacing.sm,
  },
  status: {
    color: colors.neonGreen,
    fontSize: 12,
    marginTop: spacing.md,
  },
  list: { marginBottom: spacing.lg },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
  },
  listRowActive: {
    backgroundColor: colors.neonCyan + '15',
  },
  listIcon: { color: colors.neonCyan, width: 20, fontSize: 14 },
  listLabel: { color: colors.textSecondary, fontSize: 14, flex: 1 },
  listLabelOk: { color: colors.neonGreen },
  secondaryBtn: { marginTop: spacing.sm },
  skip: { marginTop: spacing.md },
});
