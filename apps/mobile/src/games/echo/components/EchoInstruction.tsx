import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components';
import { colors, spacing } from '@/theme';
import { EchoRoundPhase } from '../engine/types';

export interface EchoPromptCopy {
  primary: string;
  secondary?: string;
  tone: 'default' | 'active' | 'success' | 'error';
}

export function getEchoPhasePrompt(
  phase: EchoRoundPhase,
  roundIndex: number,
  showTutorialCopy: boolean
): EchoPromptCopy {
  switch (phase) {
    case 'initializing':
    case 'preparing_round':
      return {
        primary: roundIndex === 0 ? 'Watch the signal.' : 'A new echo awaits.',
        secondary:
          roundIndex === 0
            ? 'Follow the pink path in order.'
            : `Round ${roundIndex + 1} coming up.`,
        tone: 'default',
      };
    case 'observing':
      return {
        primary: 'Watch the signal.',
        secondary: 'Notice the order and melody.',
        tone: 'active',
      };
    case 'holding_sequence':
    case 'dissolving':
      return {
        primary: 'Remember the path.',
        secondary: 'Hold the shape in your mind.',
        tone: 'active',
      };
    case 'recalling':
      return {
        primary: 'Recreate the echo.',
        secondary: showTutorialCopy
          ? 'Trace the path with your finger, or tap each node.'
          : 'Trace or tap the same path in order.',
        tone: 'active',
      };
    case 'round_success':
      return {
        primary: 'Perfect echo.',
        secondary: 'Path restored.',
        tone: 'success',
      };
    case 'round_failure':
      return {
        primary: 'Echo lost.',
        secondary: roundIndex < 2 ? 'A new path awaits.' : 'Wrapping up your run.',
        tone: 'error',
      };
    case 'transitioning_next':
      return {
        primary: 'A new echo awaits.',
        secondary: 'Clear your mind for the next path.',
        tone: 'default',
      };
    case 'paused':
      return {
        primary: 'Paused.',
        secondary: 'Resume whenever you are ready.',
        tone: 'default',
      };
    default:
      return {
        primary: 'Remember the path.',
        tone: 'default',
      };
  }
}

interface EchoInstructionProps {
  phase: EchoRoundPhase;
  roundIndex: number;
  showTutorialCopy?: boolean;
}

export const EchoInstruction = React.memo(function EchoInstruction({
  phase,
  roundIndex,
  showTutorialCopy = false,
}: EchoInstructionProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const prompt = getEchoPhasePrompt(phase, roundIndex, showTutorialCopy);

  const opacity = useSharedValue(1);
  const translateY = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 1;
      translateY.value = 0;
      return;
    }
    opacity.value = 0.25;
    translateY.value = 4;
    opacity.value = withTiming(1, {
      duration: 210,
      easing: Easing.out(Easing.cubic),
    });
    translateY.value = withTiming(0, {
      duration: 210,
      easing: Easing.out(Easing.cubic),
    });
  }, [prompt.primary, reducedMotion, opacity, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const primaryColor =
    prompt.tone === 'success'
      ? colors.brand.cobalt
      : prompt.tone === 'error'
        ? colors.brand.vermilion
        : colors.text.primary;

  return (
    <Animated.View
      style={[styles.wrap, animStyle]}
      accessibilityLiveRegion="polite"
    >
      <AppText
        variant="cardHeading"
        style={[styles.primary, { color: primaryColor }]}
      >
        {prompt.primary}
      </AppText>
      {prompt.secondary ? (
        <AppText variant="caption" tone="secondary" style={styles.secondary}>
          {prompt.secondary}
        </AppText>
      ) : (
        <View style={styles.spacer} />
      )}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
    gap: 2,
    paddingHorizontal: spacing.base,
  },
  primary: {
    textAlign: 'center',
  },
  secondary: {
    textAlign: 'center',
  },
  spacer: {
    height: 16,
  },
});
