import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { Wordmark } from '@/components';
import {
  REDUCED_TIMELINE_MS,
  TIMELINE_MS,
} from '@/features/awakening/constants';
import { colors, spacing, useResponsiveLayout } from '@/theme';

interface WordmarkSceneProps {
  elapsedMs: SharedValue<number>;
  reducedMotion: boolean;
}

const FEATHER_WIDTH = 40;

export function WordmarkScene({
  elapsedMs,
  reducedMotion,
}: WordmarkSceneProps) {
  const { isSmallWidth, isTablet } = useResponsiveLayout();
  const boxWidth = useSharedValue(isTablet ? 360 : 260);

  const containerStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      const opacity = interpolate(
        elapsedMs.value,
        [REDUCED_TIMELINE_MS.WORDMARK_FADE_START, REDUCED_TIMELINE_MS.THOUGHT_START],
        [1, 0],
        Extrapolation.CLAMP
      );
      return { opacity };
    }

    const opacity = interpolate(
      elapsedMs.value,
      [TIMELINE_MS.WORDMARK_END - 40, TIMELINE_MS.WORDMARK_END + 40],
      [1, 0],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  const wipeOverlayStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return { opacity: 0 };
    }

    const progress = interpolate(
      elapsedMs.value,
      [TIMELINE_MS.WORDMARK_HOLD_END, TIMELINE_MS.WORDMARK_END - 20],
      [0, 1],
      Extrapolation.CLAMP
    );
    // Smooth gentle ink-sweep easing
    const eased = Easing.inOut(Easing.cubic)(progress);
    const startX = boxWidth.value + 16;
    const endX = -FEATHER_WIDTH;
    const translateX = startX + (endX - startX) * eased;

    return {
      opacity: 1,
      transform: [{ translateX }],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.container, containerStyle]}
    >
      <View
        style={styles.wordmarkStage}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0) boxWidth.value = w;
        }}
      >
        <Wordmark
          size="hero"
          style={
            isTablet
              ? styles.tabletWordmark
              : isSmallWidth
                ? styles.compactWordmark
                : undefined
          }
        />

        {/* Right-to-left Warm Cream ink wipe with soft feathered leading edge */}
        <Animated.View style={[styles.wipeMask, wipeOverlayStyle]}>
          <View style={styles.featherBand1} />
          <View style={styles.featherBand2} />
          <View style={styles.featherBand3} />
          <View style={styles.solidCream} />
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
    zIndex: 4,
  },
  wordmarkStage: {
    position: 'relative',
    overflow: 'hidden',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  wipeMask: {
    position: 'absolute',
    top: -6,
    bottom: -6,
    left: 0,
    width: 640,
    flexDirection: 'row',
  },
  compactWordmark: {
    fontSize: 62,
    lineHeight: 64,
    letterSpacing: -3.0,
  },
  tabletWordmark: {
    fontSize: 92,
    lineHeight: 96,
    letterSpacing: -4.4,
  },
  featherBand1: {
    width: 14,
    backgroundColor: 'rgba(245, 240, 230, 0.28)',
  },
  featherBand2: {
    width: 14,
    backgroundColor: 'rgba(245, 240, 230, 0.65)',
  },
  featherBand3: {
    width: 12,
    backgroundColor: 'rgba(245, 240, 230, 0.9)',
  },
  solidCream: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
});
