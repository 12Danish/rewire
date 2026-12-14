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
import { NeuralNetwork } from '@/features/awakening/components/NeuralNetwork';
import {
  REDUCED_TIMELINE_MS,
  TIMELINE_MS,
} from '@/features/awakening/constants';
import { colors, layout, radius, spacing } from '@/theme';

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
    const translateY = 110 * (1 - overshoot);
    const opacity = interpolate(progress, [0, 0.25, 1], [0, 1, 1]);

    return {
      opacity,
      transform: [{ translateY }],
    };
  });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.container, sceneOpacityStyle]}
    >
      <NeuralNetwork
        elapsedMs={elapsedMs}
        active={active}
        reducedMotion={reducedMotion}
      />

      <Animated.View
        pointerEvents={ctaVisible ? 'auto' : 'none'}
        style={[
          styles.ctaDockOuter,
          { paddingBottom: Math.max(insets.bottom, spacing.base) + spacing.base },
          ctaDockStyle,
        ]}
      >
        <View style={styles.ctaCard}>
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
        </View>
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
    justifyContent: 'flex-end',
    zIndex: 1,
  },
  ctaDockOuter: {
    paddingHorizontal: layout.screenPaddingX,
    zIndex: 10,
  },
  ctaCard: {
    backgroundColor: 'rgba(245, 240, 230, 0.94)',
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  heading: {
    textAlign: 'center',
  },
  microcopy: {
    textAlign: 'center',
  },
});
