import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface PowerSourceProps {
  size: number;
  flowClock: SharedValue<number>;
  reducedMotion: boolean;
}

/**
 * Fixed electrical generator terminal occupying tile (0,0).
 * Always powered with a Cobalt core, mustard lightning symbol, subtle breathing ring,
 * and an outgoing East conductive wire stub.
 */
export const PowerSource = React.memo(function PowerSource({
  size,
  flowClock,
  reducedMotion,
}: PowerSourceProps) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      pulse.value = 0;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1150, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1150, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [reducedMotion, pulse]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.22 + pulse.value * 0.24,
    transform: [{ scale: 0.96 + pulse.value * 0.14 }],
  }));

  const stubPulseProps = useAnimatedProps(() => ({
    strokeDashoffset: -flowClock.value * 42,
  }));

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.halo,
          {
            width: Math.round(size * 0.72),
            height: Math.round(size * 0.72),
            borderRadius: Math.round(size * 0.36),
          },
          haloStyle,
        ]}
      />
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {/* Outgoing East wire stub */}
        <Path
          d="M 54 50 L 100 50"
          stroke="#D49F22"
          strokeWidth={20}
          strokeLinecap="butt"
        />
        <Path
          d="M 54 50 L 100 50"
          stroke={colors.brand.mustard}
          strokeWidth={13}
          strokeLinecap="butt"
        />
        <Path
          d="M 54 50 L 100 50"
          stroke="#FFF0B3"
          strokeWidth={5.5}
          strokeLinecap="butt"
        />
        {!reducedMotion ? (
          <AnimatedPath
            d="M 54 50 L 100 50"
            stroke="#FFFDF2"
            strokeWidth={4}
            strokeLinecap="round"
            strokeDasharray="12 30"
            animatedProps={stubPulseProps}
          />
        ) : null}
        <Circle cx={96} cy={50} r={5.5} fill="#D49F22" />

        {/* Subtle outer geometric ring */}
        <Circle
          cx={50}
          cy={50}
          r={34}
          fill="#E7ECFB"
          stroke="#BAC6F2"
          strokeWidth={2.5}
        />

        {/* Cobalt generator core */}
        <Circle
          cx={50}
          cy={50}
          r={26}
          fill={colors.brand.cobalt}
          stroke="#1A2C96"
          strokeWidth={2.5}
        />

        {/* Crisp Mustard/Cream lightning bolt */}
        <Path
          d="M 53.5 32 L 39 52.5 L 49 52.5 L 46.5 68 L 61 47.5 L 51 47.5 Z"
          fill={colors.brand.mustard}
          stroke="#FFF7D6"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  halo: {
    position: 'absolute',
    backgroundColor: 'rgba(36, 59, 197, 0.24)',
  },
});
