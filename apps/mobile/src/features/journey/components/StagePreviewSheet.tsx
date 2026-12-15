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
import { Crown, Lock, SkipForward, Sparkles, Star, X } from 'lucide-react-native';

import { StageNode } from '@/api/client';
import { AppText, Button } from '@/components';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';
import { getStageMeta, getStars } from '../stageMeta';
import { StageIcon } from './StageIcon';
import { StageStars } from './StageStars';

interface StagePreviewSheetProps {
  stage: StageNode | null;
  isGuest?: boolean;
  isProUser?: boolean;
  onClose: () => void;
  onStartExercise: (stageNumber: number) => void;
  onUnlockPro: () => void;
  onGuestAuth: () => void;
  onReplayGuestStage1?: () => void;
}

export function StagePreviewSheet({
  stage,
  isGuest = false,
  isProUser = false,
  onClose,
  onStartExercise,
  onUnlockPro,
  onGuestAuth,
  onReplayGuestStage1,
}: StagePreviewSheetProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const { screenPaddingX, sheetContainerStyle } = useResponsiveLayout();
  const backdropOpacity = useSharedValue(0);
  const sheetTranslateY = useSharedValue(340);
  const dragOffsetY = useSharedValue(0);

  useEffect(() => {
    if (!stage) return;

    dragOffsetY.value = 0;
    if (reducedMotion) {
      backdropOpacity.value = 1;
      sheetTranslateY.value = 0;
    } else {
      backdropOpacity.value = 0;
      sheetTranslateY.value = 320;
      backdropOpacity.value = withTiming(1, { duration: 200 });
      sheetTranslateY.value = withSpring(0, {
        damping: 20,
        stiffness: 230,
        mass: 0.85,
      });
    }
  }, [stage, reducedMotion, backdropOpacity, sheetTranslateY, dragOffsetY]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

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
            onCloseRef.current();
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

  if (!stage) return null;

  const meta = getStageMeta(stage.stage_number, stage.pillar, stage.title);
  const isCompleted = stage.status === 'completed';
  const isSkipped = stage.status === 'skipped';
  const isCurrent = stage.status === 'current';
  const isProLocked = stage.status === 'pro_locked';
  const isLocked = stage.status === 'locked';
  const stars = isCompleted ? getStars(stage.best_score) : 0;

  let badgeBg: string = colors.brand.cobalt;
  let iconTint: string = colors.text.inverse;
  if (isSkipped) {
    badgeBg = colors.background.primary;
    iconTint = colors.text.secondary;
  } else if (isCurrent) {
    badgeBg = colors.brand.mustard;
    iconTint = colors.brand.ink;
  } else if (isLocked || isProLocked) {
    badgeBg = colors.brand.stone;
    iconTint = isProLocked ? colors.brand.cobalt : colors.text.muted;
  }

  return (
    <Modal
      visible={Boolean(stage)}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.modalRoot}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            style={styles.backdropPress}
            onPress={onClose}
            accessibilityLabel="Dismiss stage details"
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

            {/* Header Row */}
            <View style={styles.topRow}>
              <View style={styles.eyebrowWrap}>
                <AppText variant="label" tone="cobalt">
                  STAGE 0{stage.stage_number} · {meta.pillarLabel.toUpperCase()}
                </AppText>
              </View>
              <Pressable
                onPress={onClose}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close preview"
                style={styles.closeBtn}
              >
                <X size={18} color={colors.text.secondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            {/* Exercise Hero Row */}
            <View style={styles.heroRow}>
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: badgeBg },
                  isSkipped && styles.iconBadgeSkipped,
                ]}
              >
                {isProLocked ? (
                  <Crown size={26} color={iconTint} strokeWidth={2.3} />
                ) : isSkipped ? (
                  <SkipForward size={24} color={iconTint} strokeWidth={2.3} />
                ) : isLocked ? (
                  <Lock size={24} color={iconTint} strokeWidth={2.3} />
                ) : (
                  <StageIcon
                    stageNumber={stage.stage_number}
                    color={iconTint}
                    size={28}
                    isMilestone={stage.stage_number === 5}
                  />
                )}
              </View>

              <View style={styles.titleCol}>
                <AppText variant="sectionHeading">{meta.shortTitle}</AppText>
                {stage.title !== meta.shortTitle ? (
                  <AppText variant="caption" tone="secondary">
                    {stage.title}
                  </AppText>
                ) : null}
              </View>
            </View>

            <AppText variant="body" tone="secondary">
              {stage.subtitle}
            </AppText>

            {/* Metadata Chips + Earned Stars */}
            <View style={styles.metaRow}>
              <View style={styles.chip}>
                <Sparkles size={14} color={colors.brand.cobalt} strokeWidth={2.2} />
                <AppText variant="caption" tone="cobalt">
                  +{stage.xp_reward} XP
                </AppText>
              </View>
              {isCompleted ? (
                <View style={[styles.chip, styles.scoreChip]}>
                  <Star
                    size={13}
                    color="#B88414"
                    fill={colors.brand.mustard}
                    strokeWidth={2}
                  />
                  <AppText variant="caption" tone="primary">
                    {stars}/3 Stars
                  </AppText>
                </View>
              ) : isSkipped ? (
                <View style={[styles.chip, styles.skippedChip]}>
                  <SkipForward
                    size={13}
                    color={colors.text.secondary}
                    strokeWidth={2.2}
                  />
                  <AppText variant="caption" tone="secondary">
                    Skipped
                  </AppText>
                </View>
              ) : null}
            </View>

            {isCompleted ? (
              <View style={styles.starsBox}>
                <StageStars stars={stars} />
                <AppText variant="caption" tone="secondary">
                  {stars === 3
                    ? 'Mastered! Feel free to replay anytime.'
                    : 'Completed! Replay to sharpen your best score.'}
                </AppText>
              </View>
            ) : null}

            {/* Contextual Restrictions / CTA */}
            {isGuest && stage.stage_number === 1 ? (
              isCompleted ? (
                <View style={styles.ctaGroup}>
                  <AppText variant="supporting" tone="secondary">
                    You earned {stars}/3 stars on circuit. Replay anytime to aim
                    for 3 stars, or save your progress to continue.
                  </AppText>
                  <Button
                    label="Replay Stage 1"
                    variant="secondary"
                    onPress={onReplayGuestStage1 ?? (() => onStartExercise(1))}
                  />
                  <Button label="Save progress & continue →" onPress={onGuestAuth} />
                </View>
              ) : isSkipped ? (
                <View style={styles.ctaGroup}>
                  <AppText variant="supporting" tone="secondary">
                    You skipped Stage 1 for now. Play circuit. anytime, or sign
                    up to continue to Stage 2.
                  </AppText>
                  <Button
                    label="Play Stage 1"
                    variant="secondary"
                    onPress={onReplayGuestStage1 ?? (() => onStartExercise(1))}
                  />
                  <Button label="Sign up & continue →" onPress={onGuestAuth} />
                </View>
              ) : (
                <View style={styles.ctaGroup}>
                  <AppText variant="supporting" tone="secondary">
                    Connect the power source to the bulb to complete Stage 1.
                  </AppText>
                  <Button
                    label="Try Stage 1 again →"
                    onPress={onReplayGuestStage1 ?? (() => onStartExercise(1))}
                  />
                </View>
              )
            ) : isGuest ? (
              isProLocked ? (
                <View style={styles.ctaGroup}>
                  <AppText variant="supporting" tone="secondary">
                    Stages 3, 4, and 5 unlock with Lifetime Pro ($29 one-time).
                    Sign up first to save your progress.
                  </AppText>
                  <Button label="Sign up to continue →" onPress={onGuestAuth} />
                </View>
              ) : isLocked ? (
                <View style={styles.ctaGroup}>
                  <AppText variant="supporting" tone="secondary">
                    Complete Stage {Math.max(1, stage.stage_number - 1)} first to
                    unlock this stage.
                  </AppText>
                  <Button label="Got it" variant="secondary" onPress={onClose} />
                </View>
              ) : (
                <View style={styles.ctaGroup}>
                  <AppText variant="supporting" tone="secondary">
                    Create your free account or sign in to continue to Stage{' '}
                    {stage.stage_number}.
                  </AppText>
                  <Button label="Sign up & continue →" onPress={onGuestAuth} />
                </View>
              )
            ) : isProUser && stage.stage_number >= 3 ? (
              <Button
                label="Open stage →"
                onPress={() => onStartExercise(stage.stage_number)}
              />
            ) : isCurrent ? (
              <Button
                label="Start challenge →"
                onPress={() => onStartExercise(stage.stage_number)}
              />
            ) : isSkipped ? (
              <Button
                label="Play skipped stage →"
                onPress={() => onStartExercise(stage.stage_number)}
              />
            ) : isCompleted ? (
              <Button
                label="Replay challenge →"
                variant="secondary"
                onPress={() => onStartExercise(stage.stage_number)}
              />
            ) : isProLocked ? (
              <View style={styles.ctaGroup}>
                <AppText variant="supporting" tone="secondary">
                  Stages 3, 4, and 5 require Lifetime Pro. One-time $29 unlock
                  with zero subscriptions.
                </AppText>
                <Button label="Unlock Lifetime Pro ($29)" onPress={onUnlockPro} />
              </View>
            ) : (
              <View style={styles.ctaGroup}>
                <AppText variant="supporting" tone="secondary">
                  Complete Stage {Math.max(1, stage.stage_number - 1)} first to unlock
                  this stage.
                </AppText>
                <Button label="Got it" variant="secondary" onPress={onClose} />
              </View>
            )}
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
    backgroundColor: 'rgba(23, 23, 23, 0.36)',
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
    paddingBottom: spacing.xl,
    gap: spacing.base,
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
  eyebrowWrap: {
    flex: 1,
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
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeSkipped: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#9A9284',
  },
  titleCol: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.background.primary,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  scoreChip: {
    backgroundColor: '#FBF2DB',
    borderColor: colors.brand.mustard,
  },
  skippedChip: {
    borderStyle: 'dashed',
    borderColor: '#9A9284',
  },
  starsBox: {
    backgroundColor: colors.background.primary,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  ctaGroup: {
    gap: spacing.md,
  },
});
