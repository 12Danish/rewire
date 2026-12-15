import React, { useEffect, useMemo, useRef } from 'react';
import {
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sparkles, X } from 'lucide-react-native';

import { AppText, Button } from '@/components';
import { AnimatedNoodle } from '@/features/awakening/components/AnimatedNoodle';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';
import { formatStarLabel, getStars } from '../stageMeta';
import { StageStars } from './StageStars';

interface GuestSaveSheetProps {
  visible: boolean;
  xpEarned: number;
  accuracyPct: number;
  skipped?: boolean;
  onContinue: () => void;
  onDismiss: () => void;
}

export function GuestSaveSheet({
  visible,
  xpEarned,
  accuracyPct,
  skipped = false,
  onContinue,
  onDismiss,
}: GuestSaveSheetProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const { screenPaddingX, sheetContainerStyle } = useResponsiveLayout();
  const backdropOpacity = useSharedValue(0);
  const sheetTranslateY = useSharedValue(340);
  const dragOffsetY = useSharedValue(0);

  useEffect(() => {
    if (!visible) return;

    dragOffsetY.value = 0;
    if (reducedMotion) {
      backdropOpacity.value = 1;
      sheetTranslateY.value = 0;
    } else {
      backdropOpacity.value = 0;
      sheetTranslateY.value = 320;
      backdropOpacity.value = withTiming(1, { duration: 180 });
      sheetTranslateY.value = withSpring(0, {
        damping: 22,
        stiffness: 280,
        mass: 0.8,
      });
    }
  }, [visible, reducedMotion, backdropOpacity, sheetTranslateY, dragOffsetY]);

  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 8 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderMove: (_, gesture) => {
          if (gesture.dy > 0) {
            dragOffsetY.value = gesture.dy;
          }
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > 85 || gesture.vy > 0.85) {
            onDismissRef.current();
          } else {
            dragOffsetY.value = withSpring(0, { damping: 18, stiffness: 260 });
          }
        },
      }),
    [dragOffsetY]
  );

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetTranslateY.value + dragOffsetY.value }],
  }));

  if (!visible) return null;

  const earnedStars = getStars(accuracyPct);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <View style={styles.modalRoot}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            style={styles.backdropPress}
            onPress={onDismiss}
            accessibilityLabel="Dismiss signup prompt"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheetWrap,
            sheetContainerStyle,
            { paddingHorizontal: screenPaddingX },
            sheetStyle,
          ]}
          {...panResponder.panHandlers}
        >
          <SafeAreaView edges={['bottom']} style={styles.sheetSafe}>
            <View style={styles.dragHandle} />

            <View style={styles.topRow}>
              <View style={styles.xpPill}>
                <Sparkles size={13} color={colors.brand.cobalt} strokeWidth={2.4} />
                <AppText variant="label" tone="cobalt">
                  {skipped
                    ? 'STAGE 2 UNLOCKED'
                    : `STAGE 1 COMPLETE · +${xpEarned} XP`}
                </AppText>
              </View>
              <Pressable
                onPress={onDismiss}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close signup prompt"
                style={styles.closeBtn}
              >
                <X size={18} color={colors.text.secondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            <View style={styles.heroRow}>
              <AnimatedNoodle
                size={64}
                pose={skipped ? 'idle' : 'celebrate'}
                includeCelebrate={!skipped}
              />
              <View style={styles.heroTextCol}>
                {!skipped ? (
                  <StageStars stars={earnedStars} animateReveal />
                ) : null}
                <AppText variant="sectionHeading">
                  {skipped
                    ? 'Sign up to continue your path'
                    : 'Save your progress & keep thinking'}
                </AppText>
              </View>
            </View>

            <AppText variant="body" tone="secondary">
              {skipped
                ? 'Verify your email once to continue onto Stage 2, save your progress, and replay circuit. anytime.'
                : `Verify your email once to bank your ${xpEarned} XP (${formatStarLabel(earnedStars)} on circuit.), find your starting point, and unlock Stage 2.`}
            </AppText>

            <View style={styles.ctaStack}>
              <Button
                label={
                  skipped
                    ? 'Sign up & continue →'
                    : 'Save progress & continue →'
                }
                onPress={onContinue}
              />
              <View style={styles.secondaryRow}>
                <Pressable
                  onPress={onContinue}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="I already have an account"
                  style={styles.textAction}
                >
                  <AppText variant="button" tone="cobalt">
                    I already have an account
                  </AppText>
                </Pressable>
                <Pressable
                  onPress={onDismiss}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Explore map first"
                  style={styles.textAction}
                >
                  <AppText variant="caption" tone="muted">
                    Explore map
                  </AppText>
                </Pressable>
              </View>
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(23, 23, 23, 0.34)',
  },
  backdropPress: {
    flex: 1,
  },
  sheetWrap: {
    backgroundColor: colors.background.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: colors.map.headerBorder,
    paddingTop: spacing.sm,
  },
  sheetSafe: {
    paddingBottom: spacing.base,
    gap: spacing.md,
  },
  dragHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.border.default,
    marginBottom: spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  xpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.interactive.primarySubtle,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.background.primary,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heroTextCol: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 4,
  },
  ctaStack: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
    paddingTop: 2,
  },
  textAction: {
    paddingVertical: spacing.xs,
  },
});
