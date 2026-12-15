import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button } from '@/components';
import { CorticalBrain } from '@/features/awakening/components/CorticalBrain';
import {
  REDUCED_TIMELINE_MS,
  TIMELINE_MS,
} from '@/features/awakening/constants';
import { colors, spacing, useResponsiveLayout } from '@/theme';

interface NeuralSceneProps {
  elapsedMs: SharedValue<number>;
  reducedMotion: boolean;
  active: boolean;
  ctaVisible: boolean;
  onStartThinking: () => void;
}

export function NeuralScene({
  elapsedMs,
  reducedMotion,
  active,
  ctaVisible,
  onStartThinking,
}: NeuralSceneProps) {
  const insets = useSafeAreaInsets();
  const { height, isShortHeight, isTablet, screenPaddingX } = useResponsiveLayout();

  // Reserve clean editorial room at top (controls) and bottom (frameless CTA)
  const reservedVertical = isShortHeight ? 235 : isTablet ? 310 : 265;
  const brainMaxHeight = Math.max(
    isShortHeight ? 175 : 220,
    height - insets.top - insets.bottom - reservedVertical
  );

  const sceneOpacityStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      const opacity = interpolate(
        elapsedMs.value,
        [REDUCED_TIMELINE_MS.NEURAL_START - 120, REDUCED_TIMELINE_MS.NEURAL_START + 180],
        [0, 1],
        Extrapolation.CLAMP
      );
      return { opacity };
    }

    const opacity = interpolate(
      elapsedMs.value,
      [TIMELINE_MS.NEURAL_IGNITE_START - 220, TIMELINE_MS.NEURAL_IGNITE_START + 80],
      [0, 1],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  const ctaDockStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      const opacity = interpolate(
        elapsedMs.value,
        [REDUCED_TIMELINE_MS.CTA_ENTER, REDUCED_TIMELINE_MS.CTA_ENTER + 260],
        [0, 1],
        Extrapolation.CLAMP
      );
      return { opacity };
    }

    const progress = interpolate(
      elapsedMs.value,
      [TIMELINE_MS.CTA_ENTER, TIMELINE_MS.CTA_ENTER + 580],
      [0, 1],
      Extrapolation.CLAMP
    );
    const overshoot = Easing.out(Easing.back(1.25))(progress);
    const translateY = 96 * (1 - overshoot);
    const opacity = interpolate(progress, [0, 0.25, 1], [0, 1, 1]);

    return {
      opacity,
      transform: [{ translateY }],
    };
  });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.container,
        {
          paddingHorizontal: screenPaddingX,
          paddingTop:
            Math.max(insets.top, spacing.base) +
            (isShortHeight ? spacing.xl : spacing['2xl']),
          paddingBottom:
            Math.max(insets.bottom, spacing.base) +
            (isShortHeight ? spacing.md : spacing.lg),
        },
        sceneOpacityStyle,
      ]}
    >
      {/* Upper-Middle Centered Anatomical Cortical Brain */}
      <View style={styles.brainStage} pointerEvents="none">
        <CorticalBrain
          elapsedMs={elapsedMs}
          active={active}
          reducedMotion={reducedMotion}
          maxHeight={brainMaxHeight}
        />
      </View>

      {/* Frameless Editorial Poster CTA Directly on Warm Cream */}
      <Animated.View
        pointerEvents={ctaVisible ? 'auto' : 'none'}
        style={[styles.ctaBlock, isTablet && styles.ctaBlockTablet, ctaDockStyle]}
      >
        <AppText variant="pageHeading" style={styles.heading}>
          Your mind. Your move.
        </AppText>
        <Button label="Start thinking →" onPress={onStartThinking} />
        <AppText
          variant="supporting"
          tone="secondary"
          style={styles.microcopy}
        >
          Train your thinking muscles independently.
        </AppText>
      </Animated.View>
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
    justifyContent: 'space-between',
    zIndex: 1,
  },
  brainStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBlock: {
    width: '100%',
    gap: spacing.md,
    paddingTop: spacing.base,
    zIndex: 10,
  },
  ctaBlockTablet: {
    maxWidth: 460,
    alignSelf: 'center',
  },
  heading: {
    textAlign: 'center',
  },
  microcopy: {
    textAlign: 'center',
  },
});
