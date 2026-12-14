import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Star } from 'lucide-react-native';

import { triggerSelectionHaptic } from '@/lib/haptics';
import { colors } from '@/theme';

interface StarRewardBurstProps {
  stars: number;
  maxStars?: number;
  size?: number;
  animate?: boolean;
}

function BurstStarSlot({
  index,
  earned,
  baseSize,
  animate,
  reducedMotion,
}: {
  index: number;
  earned: boolean;
  baseSize: number;
  animate: boolean;
  reducedMotion: boolean;
}) {
  const isCenter = index === 1;
  const starSize = isCenter ? Math.round(baseSize * 1.18) : baseSize;
  const boxSize = Math.round(starSize * 1.42);
  const delayMs = 150 + index * 240;

  const starScale = useSharedValue(animate && !reducedMotion && earned ? 0.12 : 1);
  const starRotate = useSharedValue(animate && !reducedMotion && earned ? -26 : 0);
  const starTranslateY = useSharedValue(animate && !reducedMotion && earned ? 16 : 0);
  const burstScale = useSharedValue(0.35);
  const burstOpacity = useSharedValue(0);

  useEffect(() => {
    if (!animate || reducedMotion || !earned) {
      starScale.value = 1;
      starRotate.value = 0;
      starTranslateY.value = 0;
      burstOpacity.value = 0;
      return;
    }

    starScale.value = 0.12;
    starRotate.value = -26;
    starTranslateY.value = 16;
    burstScale.value = 0.35;
    burstOpacity.value = 0;

    starScale.value = withDelay(
      delayMs,
      withSpring(1, { damping: 9, stiffness: 210, mass: 0.72 })
    );
    starRotate.value = withDelay(
      delayMs,
      withSpring(0, { damping: 11, stiffness: 180 })
    );
    starTranslateY.value = withDelay(
      delayMs,
      withSpring(0, { damping: 12, stiffness: 200 })
    );

    burstScale.value = withDelay(
      delayMs + 40,
      withTiming(1.45, { duration: 480, easing: Easing.out(Easing.cubic) })
    );
    burstOpacity.value = withDelay(
      delayMs + 40,
      withSequence(
        withTiming(0.92, { duration: 90 }),
        withTiming(0, { duration: 390, easing: Easing.out(Easing.quad) })
      )
    );

    const hapticTimer = setTimeout(() => {
      void triggerSelectionHaptic(false);
    }, delayMs + 50);

    return () => clearTimeout(hapticTimer);
  }, [
    animate,
    reducedMotion,
    earned,
    delayMs,
    starScale,
    starRotate,
    starTranslateY,
    burstScale,
    burstOpacity,
  ]);

  const starStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: starTranslateY.value },
      { scale: starScale.value },
      { rotate: `${starRotate.value}deg` },
    ],
  }));

  const burstStyle = useAnimatedStyle(() => ({
    opacity: burstOpacity.value,
    transform: [{ scale: burstScale.value }],
  }));

  const half = boxSize / 2;
  const r = boxSize * 0.42;

  return (
    <View
      style={[
        styles.slot,
        { width: boxSize, height: boxSize },
        isCenter && styles.centerLift,
      ]}
    >
      {earned ? (
        <Animated.View pointerEvents="none" style={[styles.burstLayer, burstStyle]}>
          <Svg width={boxSize} height={boxSize} viewBox={`0 0 ${boxSize} ${boxSize}`}>
            <Circle
              cx={half}
              cy={half}
              r={r * 0.84}
              stroke={colors.brand.mustard}
              strokeWidth={2}
              fill="none"
            />
            <Circle cx={half} cy={half - r} r={3.2} fill={colors.neural.active} />
            <Circle cx={half + r} cy={half} r={2.8} fill={colors.brand.cobalt} />
            <Circle cx={half} cy={half + r} r={3} fill={colors.brand.mustard} />
            <Circle cx={half - r} cy={half} r={2.8} fill={colors.neural.active} />
          </Svg>
        </Animated.View>
      ) : null}

      <Animated.View style={starStyle}>
        <Star
          size={starSize}
          color={earned ? '#B88414' : '#C9C0B1'}
          fill={earned ? colors.brand.mustard : colors.background.surface}
          strokeWidth={2.2}
        />
      </Animated.View>
    </View>
  );
}

/**
 * Celebratory staggered star reward reveal with radial Bauhaus burst particles.
 * Respects OS Reduce Motion settings by resolving directly to the final state.
 */
export function StarRewardBurst({
  stars,
  maxStars = 3,
  size = 56,
  animate = true,
}: StarRewardBurstProps) {
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <View
      style={styles.row}
      accessibilityRole="text"
      accessibilityLabel={`Earned ${stars} out of ${maxStars} stars`}
    >
      {Array.from({ length: maxStars }, (_, i) => (
        <BurstStarSlot
          key={i}
          index={i}
          earned={i < stars}
          baseSize={size}
          animate={animate}
          reducedMotion={reducedMotion}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    maxWidth: '100%',
  },
  slot: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  centerLift: {
    marginTop: -16,
  },
  burstLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
