import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
} from 'react-native-reanimated';

import { AppText } from '@/components';
import { AnimatedNoodle } from '@/features/awakening/components/AnimatedNoodle';
import {
  REDUCED_TIMELINE_MS,
  TIMELINE_MS,
} from '@/features/awakening/constants';
import { spacing, useResponsiveLayout } from '@/theme';

interface NoodleSceneProps {
  elapsedMs: SharedValue<number>;
  reducedMotion: boolean;
}

export function NoodleScene({ elapsedMs, reducedMotion }: NoodleSceneProps) {
  const { width, height, isCompactPhone, isTablet } = useResponsiveLayout();
  const noodleSize = isTablet
    ? Math.min(290, Math.round(width * 0.34))
    : isCompactPhone
      ? Math.min(180, Math.round(width * 0.48))
      : Math.min(220, Math.round(width * 0.52));

  // UI-thread pose index: 0 = idle, 1 = crouch, 2 = jump
  const poseIndex = useDerivedValue<number>(() => {
    if (reducedMotion) return 0;
    const t = elapsedMs.value;
    if (t >= TIMELINE_MS.NOODLE_JUMP_LAUNCH) return 2;
    if (t >= TIMELINE_MS.NOODLE_CROUCH_START) return 1;
    return 0;
  });

  const sceneContainerStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      const opacity = interpolate(
        elapsedMs.value,
        [
          REDUCED_TIMELINE_MS.NOODLE_START - 120,
          REDUCED_TIMELINE_MS.NOODLE_START + 180,
          REDUCED_TIMELINE_MS.NEURAL_START - 250,
          REDUCED_TIMELINE_MS.NEURAL_START,
        ],
        [0, 1, 1, 0],
        Extrapolation.CLAMP
      );
      return { opacity };
    }

    const opacity = interpolate(
      elapsedMs.value,
      [
        TIMELINE_MS.NOODLE_ENTER - 80,
        TIMELINE_MS.NOODLE_ENTER + 120,
        TIMELINE_MS.NOODLE_EXIT_END - 40,
        TIMELINE_MS.NOODLE_EXIT_END + 40,
      ],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  const noodleMotionStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      const scale = interpolate(
        elapsedMs.value,
        [REDUCED_TIMELINE_MS.NOODLE_START, REDUCED_TIMELINE_MS.NOODLE_START + 250],
        [0.96, 1],
        Extrapolation.CLAMP
      );
      return {
        transform: [{ scale }],
      };
    }

    const t = elapsedMs.value;
    const enterEnd = TIMELINE_MS.NOODLE_ENTER + 450;
    const gestureAt = TIMELINE_MS.NOODLE_IDLE_GESTURE;

    // 1. Entrance bounce + squash-and-stretch (450ms)
    if (t < TIMELINE_MS.NOODLE_ENTER) {
      return {
        transform: [{ translateY: 95 }, { scaleX: 0.88 }, { scaleY: 1.14 }],
      };
    }

    if (t < enterEnd) {
      const p = (t - TIMELINE_MS.NOODLE_ENTER) / 450;
      const translateY = interpolate(
        p,
        [0, 0.52, 0.78, 1],
        [95, -14, 4, 0],
        Extrapolation.CLAMP
      );
      const scaleX = interpolate(
        p,
        [0, 0.52, 0.76, 1],
        [0.88, 0.96, 1.06, 1],
        Extrapolation.CLAMP
      );
      const scaleY = interpolate(
        p,
        [0, 0.52, 0.76, 1],
        [1.14, 1.05, 0.94, 1],
        Extrapolation.CLAMP
      );
      return {
        transform: [{ translateY }, { scaleX }, { scaleY }],
      };
    }

    // 2. Idle breathing + expressive dialogue tilt
    if (t < TIMELINE_MS.NOODLE_CROUCH_START) {
      const breathPhase = ((t - enterEnd) / 1400) * Math.PI * 2;
      const breathY = Math.sin(breathPhase) * 4;
      const gestureRot = interpolate(
        t,
        [gestureAt, gestureAt + 160, gestureAt + 360, gestureAt + 550],
        [0, -5, 3.5, 0],
        Extrapolation.CLAMP
      );
      const gestureScaleY = interpolate(
        t,
        [gestureAt, gestureAt + 150, gestureAt + 350],
        [1, 1.03, 1],
        Extrapolation.CLAMP
      );
      return {
        transform: [
          { translateY: breathY },
          { rotate: `${gestureRot}deg` },
          { scaleX: 1 },
          { scaleY: gestureScaleY },
        ],
      };
    }

    // 3. Anticipation crouch (6.80s - 6.96s)
    if (t < TIMELINE_MS.NOODLE_JUMP_LAUNCH) {
      const p =
        (t - TIMELINE_MS.NOODLE_CROUCH_START) /
        (TIMELINE_MS.NOODLE_JUMP_LAUNCH - TIMELINE_MS.NOODLE_CROUCH_START);
      const eased = Easing.out(Easing.quad)(p);
      return {
        transform: [
          { translateY: 14 * eased },
          { scaleX: 1 + 0.1 * eased },
          { scaleY: 1 - 0.14 * eased },
          { rotate: '0deg' },
        ],
      };
    }

    // 4. Upward spring launch to apex (6.96s - 7.40s)
    if (t < TIMELINE_MS.NOODLE_FALL_START) {
      const p =
        (t - TIMELINE_MS.NOODLE_JUMP_LAUNCH) /
        (TIMELINE_MS.NOODLE_FALL_START - TIMELINE_MS.NOODLE_JUMP_LAUNCH);
      const arc = Easing.out(Easing.cubic)(p);
      const translateY = 14 + (-145 - 14) * arc;
      const scaleX = interpolate(p, [0, 0.25, 1], [0.91, 0.96, 1]);
      const scaleY = interpolate(p, [0, 0.25, 1], [1.12, 1.05, 1]);
      const rot = interpolate(p, [0, 0.4, 1], [-6, -4, 0]);
      return {
        transform: [
          { translateY },
          { scaleX },
          { scaleY },
          { rotate: `${rot}deg` },
        ],
      };
    }

    // 5. Gravity-driven downward fall offscreen (7.40s - 8.00s)
    const fallP = Math.min(
      1,
      (t - TIMELINE_MS.NOODLE_FALL_START) /
        (TIMELINE_MS.NOODLE_EXIT_END - TIMELINE_MS.NOODLE_FALL_START)
    );
    const fallEased = Easing.in(Easing.quad)(fallP);
    const exitY = height * 0.78;
    const translateY = -145 + (exitY + 145) * fallEased;
    const rot = interpolate(fallP, [0, 1], [0, 9]);
    const stretchY = interpolate(fallP, [0, 0.6, 1], [1, 1.06, 1.1]);

    return {
      transform: [
        { translateY },
        { scaleX: 0.96 },
        { scaleY: stretchY },
        { rotate: `${rot}deg` },
      ],
    };
  });

  const dialogue1Style = useAnimatedStyle(() => {
    const start = reducedMotion
      ? REDUCED_TIMELINE_MS.NOODLE_START + 150
      : TIMELINE_MS.NOODLE_DIALOGUE_1;
    const fadeStart = reducedMotion
      ? REDUCED_TIMELINE_MS.NEURAL_START - 250
      : TIMELINE_MS.NOODLE_CROUCH_START;
    const fadeEnd = reducedMotion
      ? REDUCED_TIMELINE_MS.NEURAL_START
      : TIMELINE_MS.NOODLE_CROUCH_START + 420;

    const fadeIn = interpolate(
      elapsedMs.value,
      [start, start + 220],
      [0, 1],
      Extrapolation.CLAMP
    );
    const fadeOut = interpolate(
      elapsedMs.value,
      [fadeStart, fadeEnd],
      [1, 0],
      Extrapolation.CLAMP
    );
    const ty = reducedMotion
      ? 0
      : interpolate(
          elapsedMs.value,
          [start, start + 240],
          [14, 0],
          Extrapolation.CLAMP
        );
    return { opacity: fadeIn * fadeOut, transform: [{ translateY: ty }] };
  });

  const dialogue2Style = useAnimatedStyle(() => {
    const start = reducedMotion
      ? REDUCED_TIMELINE_MS.NOODLE_START + 320
      : TIMELINE_MS.NOODLE_DIALOGUE_2;
    const fadeStart = reducedMotion
      ? REDUCED_TIMELINE_MS.NEURAL_START - 250
      : TIMELINE_MS.NOODLE_CROUCH_START;
    const fadeEnd = reducedMotion
      ? REDUCED_TIMELINE_MS.NEURAL_START
      : TIMELINE_MS.NOODLE_CROUCH_START + 420;

    const fadeIn = interpolate(
      elapsedMs.value,
      [start, start + 240],
      [0, 1],
      Extrapolation.CLAMP
    );
    const fadeOut = interpolate(
      elapsedMs.value,
      [fadeStart, fadeEnd],
      [1, 0],
      Extrapolation.CLAMP
    );
    const ty = reducedMotion
      ? 0
      : interpolate(
          elapsedMs.value,
          [start, start + 260],
          [14, 0],
          Extrapolation.CLAMP
        );
    return { opacity: fadeIn * fadeOut, transform: [{ translateY: ty }] };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.container, sceneContainerStyle]}
    >
      <View style={styles.centerStage}>
        <Animated.View style={noodleMotionStyle}>
          <AnimatedNoodle size={noodleSize} poseIndex={poseIndex} />
        </Animated.View>

        <View style={[styles.dialogueBox, isTablet && styles.dialogueBoxTablet]}>
          <Animated.View style={dialogue1Style}>
            <AppText
              variant="heroHeading"
              style={[
                styles.dialogueLine1,
                isCompactPhone && styles.dialogueLine1Compact,
                isTablet && styles.dialogueLine1Tablet,
              ]}
            >
              Let’s give AI a quick break
            </AppText>
          </Animated.View>

          <Animated.View style={dialogue2Style}>
            <AppText
              variant="heroHeading"
              tone="cobalt"
              style={[
                styles.dialogueLine2,
                isCompactPhone && styles.dialogueLine2Compact,
                isTablet && styles.dialogueLine2Tablet,
              ]}
            >
              and flex those brain muscles.
            </AppText>
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    zIndex: 2,
  },
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  dialogueBox: {
    alignItems: 'center',
    gap: spacing.xs,
    maxWidth: 360,
  },
  dialogueBoxTablet: {
    maxWidth: 600,
    gap: spacing.sm,
  },
  dialogueLine1: {
    fontSize: 28,
    lineHeight: 34,
    textAlign: 'center',
  },
  dialogueLine1Compact: {
    fontSize: 24,
    lineHeight: 30,
  },
  dialogueLine1Tablet: {
    fontSize: 38,
    lineHeight: 46,
  },
  dialogueLine2: {
    fontSize: 30,
    lineHeight: 36,
    textAlign: 'center',
  },
  dialogueLine2Compact: {
    fontSize: 26,
    lineHeight: 32,
  },
  dialogueLine2Tablet: {
    fontSize: 42,
    lineHeight: 50,
  },
});
