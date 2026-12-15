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
import { Check, Crown, Lock } from 'lucide-react-native';

import { StageNode } from '@/api/client';
import { AppText } from '@/components';
import { colors, radius } from '@/theme';
import { getStageMeta, getStars } from '../stageMeta';
import { NODE_BUTTON_TOP_OFFSET } from './StageNodeButton';
import { StageStars } from './StageStars';

const WRAPPER_WIDTH = 168;
const LIP_DEPTH = 7;

interface JourneyMilestoneProps {
  stage: StageNode;
  cx: number;
  cy: number;
  nodeRadius: number;
  onPress: (stage: StageNode) => void;
  animateStars?: boolean;
  animateUnlock?: boolean;
  isProUser?: boolean;
}

/**
 * Distinct final destination medallion (Stage 5) with concentric Bauhaus frame,
 * crown crest, tactile depth, and architectural celebration treatment.
 */
export function JourneyMilestone({
  stage,
  cx,
  cy,
  nodeRadius,
  onPress,
  animateStars = false,
  animateUnlock = false,
  isProUser = false,
}: JourneyMilestoneProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const diameter = nodeRadius * 2;

  const isCompleted = stage.status === 'completed';
  const isCurrent = stage.status === 'current';
  const isProLocked = stage.status === 'pro_locked';
  const isProUnlockedPreview = isProUser && !isCompleted && !isCurrent;
  const isLocked =
    (stage.status === 'locked' && !isProUnlockedPreview) || isProLocked;

  const meta = getStageMeta(stage.stage_number, stage.pillar, stage.title);
  const stars = isCompleted ? getStars(stage.best_score) : 0;

  const pressOffset = useSharedValue(0);
  const shakeX = useSharedValue(0);
  const idlePulse = useSharedValue(1);

  useEffect(() => {
    if ((isCurrent || isCompleted) && !reducedMotion) {
      idlePulse.value = withRepeat(
        withSequence(
          withTiming(1.03, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    } else {
      idlePulse.value = 1;
    }
  }, [isCurrent, isCompleted, reducedMotion, idlePulse]);

  useEffect(() => {
    if (animateUnlock && !reducedMotion) {
      idlePulse.value = 0.82;
      idlePulse.value = withSpring(1, { damping: 10, stiffness: 200 });
    }
  }, [animateUnlock, reducedMotion, idlePulse]);

  const faceAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pressOffset.value }, { scale: idlePulse.value }],
  }));

  const rowShakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  let faceBg: string = colors.map.lockedFace;
  let lipBg: string = colors.map.lockedLip;
  let ringBorder: string = '#D3CCC0';
  let iconColor: string = colors.text.muted;

  if (isCompleted) {
    faceBg = colors.map.completedFace;
    lipBg = colors.map.completedLip;
    ringBorder = colors.brand.mustard;
    iconColor = colors.brand.mustard;
  } else if (isCurrent) {
    faceBg = colors.map.currentFace;
    lipBg = colors.map.currentLip;
    ringBorder = colors.brand.cobalt;
    iconColor = colors.brand.ink;
  } else if (isProUnlockedPreview) {
    faceBg = '#EDF0FB';
    lipBg = '#C2CBF0';
    ringBorder = colors.brand.cobalt;
    iconColor = colors.brand.cobalt;
  } else if (isProLocked) {
    faceBg = '#E8E1D3';
    lipBg = '#BEB6A6';
    ringBorder = colors.brand.cobalt;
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
        { top: topCoord, left: leftCoord, width: WRAPPER_WIDTH },
        rowShakeStyle,
      ]}
    >
      <View style={styles.topBadgeSlot}>
        {isCompleted ? (
          <StageStars stars={stars} animateReveal={animateStars} />
        ) : isCurrent ? (
          <View style={styles.summitBadge}>
            <AppText variant="label" tone="inverse" style={styles.summitBadgeText}>
              FINAL STAGE
            </AppText>
          </View>
        ) : (
          <View style={styles.destinationPill}>
            <AppText variant="label" tone="secondary" style={styles.destinationText}>
              SUMMIT
            </AppText>
          </View>
        )}
      </View>

      <View
        style={[
          styles.buttonContainer,
          { width: diameter, height: diameter + LIP_DEPTH },
        ]}
      >
        {/* Outer Bauhaus Halo Ring */}
        <View
          pointerEvents="none"
          style={[
            styles.haloRing,
            {
              width: diameter + 16,
              height: diameter + 16,
              borderRadius: (diameter + 16) / 2,
              borderColor: ringBorder,
              opacity: isLocked && !isProLocked ? 0.55 : 0.9,
            },
          ]}
        />

        {/* Solid Depth Lip */}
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

        <Pressable
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Final Milestone Stage ${stage.stage_number}: ${meta.shortTitle}`}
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
                borderColor: ringBorder,
              },
              faceAnimatedStyle,
            ]}
          >
            {isCompleted ? (
              <View style={styles.completedIconStack}>
                <Crown size={24} color={colors.brand.mustard} strokeWidth={2.5} />
                <Check size={14} color={colors.text.inverse} strokeWidth={3.2} />
              </View>
            ) : isCurrent || isProUnlockedPreview ? (
              <Crown size={32} color={iconColor} strokeWidth={2.5} />
            ) : (
              <View style={styles.lockedStack}>
                <Crown size={22} color={iconColor} strokeWidth={2.1} />
                <Lock size={14} color={iconColor} strokeWidth={2.3} />
              </View>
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
  summitBadge: {
    backgroundColor: colors.brand.cobalt,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  summitBadgeText: {
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.8,
  },
  destinationPill: {
    backgroundColor: 'rgba(252, 244, 234, 0.9)',
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  destinationText: {
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 0.8,
  },
  buttonContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  haloRing: {
    position: 'absolute',
    top: -8,
    borderWidth: 2,
    borderStyle: 'dashed',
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
    borderWidth: 2.5,
  },
  completedIconStack: {
    alignItems: 'center',
    gap: 1,
  },
  lockedStack: {
    alignItems: 'center',
    gap: 2,
  },
  proPill: {
    position: 'absolute',
    top: -6,
    right: -10,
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
