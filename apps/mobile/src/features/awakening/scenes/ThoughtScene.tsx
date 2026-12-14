import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';

import { AppText } from '@/components';
import { FloatingDoodles } from '@/features/awakening/components/FloatingDoodles';
import {
  REDUCED_TIMELINE_MS,
  TIMELINE_MS,
} from '@/features/awakening/constants';
import { colors, spacing } from '@/theme';

interface ThoughtSceneProps {
  elapsedMs: SharedValue<number>;
  reducedMotion: boolean;
  active: boolean;
}

export function ThoughtScene({
  elapsedMs,
  reducedMotion,
  active,
}: ThoughtSceneProps) {
  const { width } = useWindowDimensions();

  const containerStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      const opacity = interpolate(
        elapsedMs.value,
        [
          REDUCED_TIMELINE_MS.THOUGHT_START - 120,
          REDUCED_TIMELINE_MS.THOUGHT_START + 160,
          REDUCED_TIMELINE_MS.NOODLE_START - 220,
          REDUCED_TIMELINE_MS.NOODLE_START,
        ],
        [0, 1, 1, 0],
        Extrapolation.CLAMP
      );
      return { opacity };
    }

    const fadeIn = interpolate(
      elapsedMs.value,
      [TIMELINE_MS.THOUGHT_START - 80, TIMELINE_MS.THOUGHT_START + 160],
      [0, 1],
      Extrapolation.CLAMP
    );

    const swipeProgress = interpolate(
      elapsedMs.value,
      [TIMELINE_MS.THOUGHT_SWIPE_START, TIMELINE_MS.THOUGHT_END - 20],
      [0, 1],
      Extrapolation.CLAMP
    );
    const swipeEased = Easing.inOut(Easing.cubic)(swipeProgress);
    const translateX = -swipeEased * (width * 1.08);
    const fadeOut = swipeProgress >= 0.99 ? 0 : 1;

    return {
      opacity: fadeIn * fadeOut,
      transform: [{ translateX }],
    };
  });

  const line1Style = useAnimatedStyle(() => {
    const start = reducedMotion
      ? REDUCED_TIMELINE_MS.THOUGHT_START
      : TIMELINE_MS.THOUGHT_START + 50;
    const opacity = interpolate(
      elapsedMs.value,
      [start, start + 240],
      [0, 1],
      Extrapolation.CLAMP
    );
    const translateY = reducedMotion
      ? 0
      : interpolate(
          elapsedMs.value,
          [start, start + 280],
          [16, 0],
          Extrapolation.CLAMP
        );
    return { opacity, transform: [{ translateY }] };
  });

  const line2Style = useAnimatedStyle(() => {
    const start = reducedMotion
      ? REDUCED_TIMELINE_MS.THOUGHT_START + 90
      : TIMELINE_MS.THOUGHT_START + 220;
    const opacity = interpolate(
      elapsedMs.value,
      [start, start + 240],
      [0, 1],
      Extrapolation.CLAMP
    );
    const translateY = reducedMotion
      ? 0
      : interpolate(
          elapsedMs.value,
          [start, start + 280],
          [16, 0],
          Extrapolation.CLAMP
        );
    return { opacity, transform: [{ translateY }] };
  });

  const line3Style = useAnimatedStyle(() => {
    const start = reducedMotion
      ? REDUCED_TIMELINE_MS.THOUGHT_START + 180
      : TIMELINE_MS.THOUGHT_START + 420;
    const opacity = interpolate(
      elapsedMs.value,
      [start, start + 260],
      [0, 1],
      Extrapolation.CLAMP
    );
    const translateY = reducedMotion
      ? 0
      : interpolate(
          elapsedMs.value,
          [start, start + 300],
          [18, 0],
          Extrapolation.CLAMP
        );
    return { opacity, transform: [{ translateY }] };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.container, containerStyle]}
    >
      <FloatingDoodles active={active} reducedMotion={reducedMotion} />

      <View style={styles.questionColumn}>
        <Animated.View style={[styles.line1Wrap, line1Style]}>
          <AppText variant="heroHeading" style={styles.questionText}>
            When was the last time
          </AppText>
        </Animated.View>

        <Animated.View style={[styles.line2Wrap, line2Style]}>
          <AppText variant="heroHeading" style={styles.questionText}>
            you solved something
          </AppText>
        </Animated.View>

        <Animated.View style={[styles.line3Wrap, line3Style]}>
          <AppText
            variant="heroHeading"
            tone="cobalt"
            style={styles.emphasisText}
          >
            without AI?
          </AppText>
        </Animated.View>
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
    backgroundColor: colors.background.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    zIndex: 3,
  },
  questionColumn: {
    width: '100%',
    maxWidth: 360,
    gap: spacing.xs,
    zIndex: 2,
  },
  line1Wrap: {
    alignSelf: 'flex-start',
  },
  line2Wrap: {
    alignSelf: 'center',
  },
  line3Wrap: {
    alignSelf: 'flex-end',
    marginTop: spacing.xs,
  },
  questionText: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.9,
  },
  emphasisText: {
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.1,
  },
});
