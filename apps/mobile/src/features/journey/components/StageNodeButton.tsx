import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Check, Crown, Lock, SkipForward } from 'lucide-react-native';

import { StageNode } from '@/api/client';
import { AppText } from '@/components';
import { colors, radius } from '@/theme';
import { getStageMeta, getStars } from '../stageMeta';
import { StageIcon } from './StageIcon';
import { StageStars } from './StageStars';

export const NODE_BUTTON_TOP_OFFSET = 36;
const WRAPPER_WIDTH = 156;
const LIP_DEPTH = 6;

interface StageNodeButtonProps {
  stage: StageNode;
  cx: number;
  cy: number;
  nodeRadius: number;
  onPress: (stage: StageNode) => void;
  animateStars?: boolean;
  animateUnlock?: boolean;
  isProUser?: boolean;
}

export function StageNodeButton({
  stage,
  cx,
  cy,
  nodeRadius,
  onPress,
  animateStars = false,
  animateUnlock = false,
  isProUser = false,
}: StageNodeButtonProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const diameter = nodeRadius * 2;

  const isCompleted = stage.status === 'completed';
  const isSkipped = stage.status === 'skipped';
  const isCurrent = stage.status === 'current';
  const isProLocked = stage.status === 'pro_locked';
  const isProUnlockedPreview =
    isProUser && stage.stage_number >= 3 && !isCompleted && !isCurrent;
  const isLocked =
    (stage.status === 'locked' && !isProUnlockedPreview) || isProLocked;

  const meta = getStageMeta(stage.stage_number, stage.pillar, stage.title);
  const stars = isCompleted ? getStars(stage.best_score) : 0;

  const pressOffset = useSharedValue(0);
  const shakeX = useSharedValue(0);
  const idlePulse = useSharedValue(1);
  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(0);
  const unlockScale = useSharedValue(animateUnlock && !reducedMotion ? 0.8 : 1);

  useEffect(() => {
    if (isCurrent && !reducedMotion) {
      idlePulse.value = withRepeat(
        withSequence(
          withTiming(1.035, { duration: 1250, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 1250, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
      ringScale.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 0 }),
          withTiming(1.42, { duration: 1800, easing: Easing.out(Easing.cubic) })
        ),
        -1,
        false
      );
      ringOpacity.value = withRepeat(
        withSequence(
          withTiming(0.45, { duration: 180 }),
          withTiming(0, { duration: 1620, easing: Easing.out(Easing.quad) })
        ),
        -1,
        false
      );
    } else {
      idlePulse.value = 1;
      ringOpacity.value = 0;
    }
  }, [isCurrent, reducedMotion, idlePulse, ringScale, ringOpacity]);

  useEffect(() => {
    if (animateUnlock && !reducedMotion) {
      unlockScale.value = 0.78;
      unlockScale.value = withSpring(1, { damping: 10, stiffness: 220, mass: 0.75 });
    } else {
      unlockScale.value = 1;
    }
  }, [animateUnlock, reducedMotion, unlockScale]);

  const faceAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: pressOffset.value },
      { scale: idlePulse.value * unlockScale.value },
    ],
  }));

  const rowShakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const ringAnimatedStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  let faceBg: string = colors.map.lockedFace;
  let lipBg: string = colors.map.lockedLip;
  let faceBorder: string = '#D3CCC0';
  let iconColor: string = colors.text.muted;

  if (isCompleted) {
    faceBg = colors.map.completedFace;
    lipBg = colors.map.completedLip;
    faceBorder = '#3650DF';
    iconColor = colors.text.inverse;
  } else if (isSkipped) {
    faceBg = colors.background.surface;
    lipBg = 'transparent';
    faceBorder = '#9A9284';
    iconColor = colors.text.secondary;
  } else if (isCurrent) {
    faceBg = colors.map.currentFace;
    lipBg = colors.map.currentLip;
    faceBorder = '#F2CF70';
    iconColor = colors.brand.ink;
  } else if (isProUnlockedPreview) {
    faceBg = '#EDF0FB';
    lipBg = '#C2CBF0';
    faceBorder = colors.brand.cobalt;
    iconColor = colors.brand.cobalt;
  } else if (isProLocked) {
    faceBg = '#E8E1D3';
    lipBg = '#BEB6A6';
    faceBorder = colors.brand.cobalt;
    iconColor = colors.brand.cobalt;
  }

  const handlePressIn = () => {
    if (!reducedMotion) {
      pressOffset.value = withTiming(LIP_DEPTH - 1, { duration: 65 });
    }
  };

  const handlePressOut = () => {
    if (!reducedMotion) {
      pressOffset.value = withSpring(0, { damping: 14, stiffness: 320 });
    }
  };

  const handlePress = () => {
    if (isLocked && !reducedMotion) {
      shakeX.value = withSequence(
        withTiming(-5, { duration: 45 }),
        withTiming(5, { duration: 55 }),
        withTiming(-4, { duration: 50 }),
        withTiming(3, { duration: 45 }),
        withTiming(0, { duration: 40 })
      );
    }
    onPress(stage);
  };

  const topCoord = cy - (NODE_BUTTON_TOP_OFFSET + nodeRadius);
  const leftCoord = cx - WRAPPER_WIDTH / 2;

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          top: topCoord,
          left: leftCoord,
          width: WRAPPER_WIDTH,
        },
        rowShakeStyle,
      ]}
    >
      {/* Fixed-height above-button badge / stars slot so circle center stays locked on cx,cy */}
      <View style={styles.topBadgeSlot}>
        {isCompleted ? (
          <StageStars stars={stars} animateReveal={animateStars} />
        ) : isSkipped ? (
          <View style={styles.skippedBadge}>
            <AppText variant="label" tone="secondary" style={styles.skippedBadgeText}>
              SKIPPED
            </AppText>
          </View>
        ) : isCurrent ? (
          <View style={styles.startBadge}>
            <AppText variant="label" tone="inverse" style={styles.startBadgeText}>
              START
            </AppText>
          </View>
        ) : null}
      </View>

      {/* Tactile 3D Raised Button */}
      <View
        style={[
          styles.buttonContainer,
          { width: diameter, height: diameter + LIP_DEPTH },
        ]}
      >
        {isCurrent ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pulseRing,
              {
                width: diameter + 10,
                height: diameter + 10,
                borderRadius: (diameter + 10) / 2,
              },
              ringAnimatedStyle,
            ]}
          />
        ) : null}

        {/* Solid Bottom Lip Layer (omitted on dashed skipped nodes) */}
        {!isSkipped ? (
          <View
            pointerEvents="none"
            style={[
              styles.lipLayer,
              {
                top: LIP_DEPTH,
                width: diameter,
                height: diameter,
                borderRadius: nodeRadius,
                backgroundColor: lipBg,
              },
            ]}
          />
        ) : null}

        {/* Pressable Interactive Top Face */}
        <Pressable
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Stage ${stage.stage_number}: ${meta.shortTitle}, ${stage.status.replace('_', ' ')}`}
          style={styles.pressTarget}
        >
          <Animated.View
            style={[
              styles.faceLayer,
              {
                width: diameter,
                height: diameter,
                borderRadius: nodeRadius,
                backgroundColor: faceBg,
                borderColor: faceBorder,
                borderStyle: isSkipped ? 'dashed' : 'solid',
                borderWidth: isSkipped ? 2.5 : 2,
              },
              faceAnimatedStyle,
            ]}
          >
            {isCompleted ? (
              <Check size={28} color={iconColor} strokeWidth={3} />
            ) : isSkipped ? (
              <SkipForward size={24} color={iconColor} strokeWidth={2.3} />
            ) : isCurrent || isProUnlockedPreview ? (
              <StageIcon
                stageNumber={stage.stage_number}
                color={iconColor}
                size={27}
                strokeWidth={2.5}
              />
            ) : (
              <Lock size={22} color={iconColor} strokeWidth={2.2} />
            )}

            {isProLocked ? (
              <View style={styles.proPill}>
                <Crown size={9} color={colors.text.inverse} strokeWidth={2.4} />
                <AppText variant="label" tone="inverse" style={styles.proPillText}>
                  PRO
                </AppText>
              </View>
            ) : null}
          </Animated.View>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 6,
  },
  topBadgeSlot: {
    height: NODE_BUTTON_TOP_OFFSET,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 6,
  },
  startBadge: {
    backgroundColor: colors.brand.cobalt,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  startBadgeText: {
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.9,
  },
  skippedBadge: {
    backgroundColor: 'rgba(250, 247, 239, 0.95)',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#9A9284',
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  skippedBadgeText: {
    fontSize: 9,
    lineHeight: 13,
    letterSpacing: 0.8,
  },
  buttonContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  pulseRing: {
    position: 'absolute',
    top: -5,
    borderWidth: 2.5,
    borderColor: colors.brand.cobalt,
  },
  lipLayer: {
    position: 'absolute',
    left: 0,
  },
  pressTarget: {
    zIndex: 2,
  },
  faceLayer: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  proPill: {
    position: 'absolute',
    top: -6,
    right: -12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.brand.cobalt,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.background.surface,
  },
  proPillText: {
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 0.5,
  },
});
