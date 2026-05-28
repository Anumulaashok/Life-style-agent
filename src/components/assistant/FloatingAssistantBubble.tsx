import React, { useCallback, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAssistantPersonality } from '../../hooks/useAssistantPersonality';
import { useMagneticSnap } from '../../hooks/useMagneticSnap';
import { useAssistantStore } from '../../store/assistantStore';
import { useProactiveStore } from '../../store/proactiveStore';
import { useContextStore } from '../../store/contextStore';
import { BUBBLE_SIZE } from '../../utils/dimensions';
import { colors, radius, spacing, typography } from '../../theme';
import { RadialActionMenu } from '../../floating/RadialActionMenu';
import { routeOverlayAction } from '../../overlay/OverlayActionRouter';
import type { OverlayActionId } from '../../overlay/types';
import { useLifeOSStore } from '../../store/lifeOSStore';

const ACTIONS = [
  { id: 'focus', label: 'Focus', icon: '⚡', color: colors.neonCyan },
  { id: 'tasks', label: 'Tasks', icon: '✓', color: colors.neonGreen },
  { id: 'chat',  label: 'Chat',  icon: '◉', color: colors.neonPurple },
  { id: 'plan',  label: 'Plan',  icon: '◈', color: colors.accent },
] as const;

type ActionId = (typeof ACTIONS)[number]['id'];

// ─── Action pill ─────────────────────────────────────────────────────────────

interface ActionButtonProps {
  action: (typeof ACTIONS)[number];
  index: number;
  onPress: () => void;
}

function ActionButton({ action, index, onPress }: ActionButtonProps) {
  const tx = useSharedValue(16);
  const opacity = useSharedValue(0);

  useEffect(() => {
    tx.value = withDelay(index * 60, withSpring(0, { damping: 14, stiffness: 220 }));
    opacity.value = withDelay(index * 60, withTiming(1, { duration: 180 }));
  }, [index, opacity, tx]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={animStyle}>
      <Pressable
        style={[styles.actionPill, { borderColor: `${action.color}55` }]}
        onPress={onPress}>
        <View style={[styles.actionIconWrap, { backgroundColor: `${action.color}1a` }]}>
          <Text style={[styles.actionIconText, { color: action.color }]}>
            {action.icon}
          </Text>
        </View>
        <Text style={[styles.actionLabel, { color: action.color }]}>
          {action.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

// ─── Main bubble ──────────────────────────────────────────────────────────────

export function FloatingAssistantBubble() {
  const insets = useSafeAreaInsets();

  const panelState       = useAssistantStore(s => s.panelState);
  const personalityBanner = useAssistantStore(s => s.personalityBanner);
  const togglePanel      = useAssistantStore(s => s.togglePanel);
  const sendMessage      = useAssistantStore(s => s.sendMessage);
  const runQuickAction   = useAssistantStore(s => s.runQuickActionById);
  const position         = useAssistantStore(s => s.position);
  const bubblePulse      = useProactiveStore(s => s.bubblePulse);
  const productivityState = useContextStore(s => s.analysis?.state);
  const generatePlan     = useLifeOSStore(s => s.generatePlan);

  const [isExpanded, setIsExpanded] = React.useState(false);
  const [showRadial, setShowRadial] = React.useState(false);

  const { translateX, translateY, snapToEdge } = useMagneticSnap(
    insets.top + spacing.md,
    insets.bottom + spacing.md,
  );

  const dragScale   = useSharedValue(1);
  const glowOpacity = useSharedValue(0.3);
  const ringScale   = useSharedValue(1);
  const outerOpacity = useSharedValue(0.15);
  const startX      = useSharedValue(position.x);
  const startY      = useSharedValue(position.y);

  useAssistantPersonality();

  useEffect(() => {
    translateX.value = position.x;
    translateY.value = position.y;
  }, [position.x, position.y, translateX, translateY]);

  // Glow pulse — only animate when minimized
  useEffect(() => {
    if (panelState !== 'minimized') {
      glowOpacity.value = withTiming(0.08, { duration: 400 });
      ringScale.value   = withTiming(1,    { duration: 400 });
      outerOpacity.value = withTiming(0,   { duration: 400 });
      return;
    }

    const dur = bubblePulse === 'alert' ? 900 : 1600;

    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(0.9, { duration: dur, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.2, { duration: dur, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    ringScale.value = withRepeat(
      withSequence(
        withTiming(1.3, { duration: dur, easing: Easing.out(Easing.quad) }),
        withTiming(1,   { duration: dur, easing: Easing.in(Easing.quad) }),
      ),
      -1,
      false,
    );
    outerOpacity.value = withRepeat(
      withSequence(
        withTiming(0.2, { duration: dur * 1.3, easing: Easing.inOut(Easing.sin) }),
        withTiming(0,   { duration: dur * 1.3, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [panelState, bubblePulse, glowOpacity, ringScale, outerOpacity]);

  const glowColor =
    bubblePulse === 'alert'           ? colors.neonPink  :
    productivityState === 'distracted' ? colors.warning   :
    isExpanded                         ? colors.neonPurple :
    colors.neonCyan;

  const handleTap = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);

  const handleAction = useCallback(
    (id: ActionId) => {
      setIsExpanded(false);
      switch (id) {
        case 'focus': void runQuickAction('focus_mode'); break;
        case 'tasks': void sendMessage('Show my active tasks and priorities'); break;
        case 'chat':  togglePanel(); break;
        case 'plan':
          generatePlan();
          void sendMessage('Summarize my daily plan');
          break;
      }
    },
    [generatePlan, runQuickAction, sendMessage, togglePanel],
  );

  // ─── Gestures ──────────────────────────────────────────────────────────────

  const panGesture = Gesture.Pan()
    .onStart(() => {
      startX.value = translateX.value;
      startY.value = translateY.value;
      dragScale.value = withSpring(1.1, { damping: 12, stiffness: 300 });
      runOnJS(setIsExpanded)(false);
    })
    .onUpdate(event => {
      translateX.value = startX.value + event.translationX;
      translateY.value = startY.value + event.translationY;
    })
    .onEnd(() => {
      dragScale.value = withSpring(1, { damping: 14, stiffness: 260 });
      snapToEdge(translateX.value, translateY.value);
    });

  const tapGesture = Gesture.Tap().onEnd(() => {
    runOnJS(handleTap)();
  });

  const longPressGesture = Gesture.LongPress()
    .minDuration(400)
    .onStart(() => {
      runOnJS(setShowRadial)(true);
      runOnJS(setIsExpanded)(false);
    });

  const composed = Gesture.Simultaneous(
    panGesture.minDistance(8),
    Gesture.Exclusive(longPressGesture, tapGesture),
  );

  // ─── Animated styles ───────────────────────────────────────────────────────

  const containerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: dragScale.value },
    ],
  }));

  const glowRingStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const outerRingStyle = useAnimatedStyle(() => ({
    opacity: outerOpacity.value,
    transform: [{ scale: ringScale.value * 1.22 }],
  }));

  if (panelState === 'expanded') return null;

  const RING = BUBBLE_SIZE + 26;
  const OUTER_RING = BUBBLE_SIZE + 52;

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <RadialActionMenu
        visible={showRadial}
        onAction={(id: OverlayActionId) => {
          setShowRadial(false);
          void routeOverlayAction(id);
        }}
        onDismiss={() => setShowRadial(false)}
      />

      <GestureDetector gesture={composed}>
        <Animated.View style={[styles.container, containerStyle]}>

          {/* ── Orb with glow rings ─────────────────────────── */}
          <View style={styles.orbWrapper}>
            {/* Outer diffuse ring */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.ring,
                {
                  width: OUTER_RING,
                  height: OUTER_RING,
                  borderRadius: OUTER_RING / 2,
                  top: -(OUTER_RING - BUBBLE_SIZE) / 2,
                  left: -(OUTER_RING - BUBBLE_SIZE) / 2,
                  borderColor: glowColor,
                  shadowColor: glowColor,
                },
                outerRingStyle,
              ]}
            />
            {/* Inner pulse ring */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.ring,
                {
                  width: RING,
                  height: RING,
                  borderRadius: RING / 2,
                  top: -(RING - BUBBLE_SIZE) / 2,
                  left: -(RING - BUBBLE_SIZE) / 2,
                  borderColor: glowColor,
                  shadowColor: glowColor,
                },
                glowRingStyle,
              ]}
            />

            {/* Orb body */}
            <View
              style={[
                styles.orb,
                { borderColor: glowColor, shadowColor: glowColor },
                isExpanded && styles.orbExpanded,
              ]}>
              <View style={styles.orbMid}>
                <View style={styles.orbCore}>
                  <Text style={styles.orbIcon}>⚡</Text>
                </View>
              </View>
            </View>
          </View>

          {/* ── Right-side panel ────────────────────────────── */}
          {isExpanded ? (
            <View style={styles.actionsWrap}>
              {ACTIONS.map((action, i) => (
                <ActionButton
                  key={action.id}
                  action={action}
                  index={i}
                  onPress={() => handleAction(action.id)}
                />
              ))}
            </View>
          ) : (
            !!personalityBanner && (
              <View style={styles.tooltip}>
                <Text style={styles.tooltipText} numberOfLines={1}>
                  {personalityBanner}
                </Text>
              </View>
            )
          )}

        </Animated.View>
      </GestureDetector>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  wrapper: {
    ...StyleSheet.absoluteFill,
    zIndex: 9999,
    elevation: 9999,
  },
  container: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  orbWrapper: {
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 14,
  },
  orb: {
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    borderRadius: BUBBLE_SIZE / 2,
    backgroundColor: '#05101e',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.85,
    shadowRadius: 12,
    elevation: 10,
  },
  orbExpanded: {
    borderColor: colors.neonPurple,
    shadowColor: colors.neonPurple,
  },
  orbMid: {
    width: BUBBLE_SIZE - 12,
    height: BUBBLE_SIZE - 12,
    borderRadius: (BUBBLE_SIZE - 12) / 2,
    backgroundColor: colors.bubbleGradientEnd,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbCore: {
    width: BUBBLE_SIZE - 26,
    height: BUBBLE_SIZE - 26,
    borderRadius: (BUBBLE_SIZE - 26) / 2,
    backgroundColor: colors.bubbleGradientStart,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbIcon: {
    fontSize: 22,
  },
  actionsWrap: {
    gap: 6,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundElevated,
    borderRadius: radius.full,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 14,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 5,
  },
  actionIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actionLabel: {
    ...typography.caption,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'none',
  },
  tooltip: {
    maxWidth: 150,
    backgroundColor: colors.backgroundElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  tooltipText: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'none',
    letterSpacing: 0,
  },
});
