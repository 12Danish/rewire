import React, { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { gameAudio } from '@/games/shared/feedback/gameAudio';
import { gameHaptics } from '@/games/shared/feedback/gameHaptics';
import { colors } from '@/theme';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

/**
 * Custom rounded geometric 5-point star silhouette inside a 100x100 viewBox.
 * Crisp editorial Bauhaus corners without harsh spikes.
 */
const STAR_PATH =
  'M 50 7 C 52.4 7 54.4 8.4 55.3 10.6 L 64.4 31.8 L 87.3 33.9 C 91.9 34.3 93.8 40.0 90.3 43.1 L 72.9 58.3 L 78.1 80.9 C 79.1 85.4 74.2 89.0 70.2 86.6 L 50 74.6 L 29.8 86.6 C 25.8 89.0 20.9 85.4 21.9 80.9 L 27.1 58.3 L 9.7 43.1 C 6.2 40.0 8.1 34.3 12.7 33.9 L 35.6 31.8 L 44.7 10.6 C 45.6 8.4 47.6 7 50 7 Z';

interface AnimatedRewardStarProps {
  index: number;
  earned: boolean;
  size: number;
  delayMs: number;
  animate: boolean;
  reducedMotion: boolean;
}

export function AnimatedRewardStar({
  index,
  earned,
  size,
  delayMs,
  animate,
  reducedMotion,
}: AnimatedRewardStarProps) {
  const uniqueId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `rewire-star-clip-${uniqueId}-${index}`;

  const immediateFilled = earned && (!animate || reducedMotion);

  // fillProgress: 0 = empty (bottom), 1 = fully filled (top)
  const fillProgress = useSharedValue(immediateFilled ? 1 : 0);
  const starScale = useSharedValue(1);
  const sparkleScale = useSharedValue(0.4);
  const sparkleOpacity = useSharedValue(0);

  useEffect(() => {
    if (!earned) {
      fillProgress.value = 0;
      starScale.value = 1;
      sparkleOpacity.value = 0;
      return;
    }

    if (!animate || reducedMotion) {
      fillProgress.value = 1;
      starScale.value = 1;
      sparkleOpacity.value = 0;
      return;
    }

    fillProgress.value = 0;
    starScale.value = 1;
    sparkleScale.value = 0.45;
    sparkleOpacity.value = 0;

    // 1. Subtle anticipatory dip -> liquid fill rises bottom-to-top -> triumphant pop & spring settle
    starScale.value = withDelay(
      delayMs,
      withSequence(
        withTiming(0.92, { duration: 110, easing: Easing.out(Easing.quad) }),
        withTiming(1.0, { duration: 290 }),
        withSpring(1.14, { damping: 8, stiffness: 280, mass: 0.65 }),
        withSpring(1.0, { damping: 12, stiffness: 220 })
      )
    );

    fillProgress.value = withDelay(
      delayMs + 70,
      withTiming(1, {
        duration: 420,
        easing: Easing.out(Easing.cubic),
      })
    );

    sparkleScale.value = withDelay(
      delayMs + 430,
      withTiming(1.36, { duration: 420, easing: Easing.out(Easing.cubic) })
    );
    sparkleOpacity.value = withDelay(
      delayMs + 430,
      withSequence(
        withTiming(0.95, { duration: 75 }),
        withTiming(0, { duration: 350, easing: Easing.out(Easing.quad) })
      )
    );

    const fillSoundTimer = setTimeout(() => {
      gameAudio.play('star_filling', { starIndex: index });
    }, delayMs + 60);

    const rewardTimer = setTimeout(() => {
      gameAudio.play('star_awarded', { starIndex: index });
      gameHaptics.trigger('reward', reducedMotion);
    }, delayMs + 430);

    return () => {
      clearTimeout(fillSoundTimer);
      clearTimeout(rewardTimer);
    };
  }, [
    earned,
    animate,
    reducedMotion,
    delayMs,
    index,
    fillProgress,
    starScale,
    sparkleScale,
    sparkleOpacity,
  ]);

  const fillRectProps = useAnimatedProps(() => {
    const h = Math.max(0, Math.min(100, fillProgress.value * 100));
    return {
      y: 100 - h,
      height: h,
    };
  });

  const crestRectProps = useAnimatedProps(() => {
    const y = 100 - fillProgress.value * 100;
    const visible = fillProgress.value > 0.04 && fillProgress.value < 0.96 ? 0.78 : 0;
    return {
      y: y - 2,
      opacity: visible,
    };
  });

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: starScale.value }],
  }));

  const sparkleStyle = useAnimatedStyle(() => ({
    opacity: sparkleOpacity.value,
    transform: [{ scale: sparkleScale.value }],
  }));

  const frameSize = Math.round(size * 1.32);

  return (
    <View
      style={[
        styles.slot,
        { width: frameSize, height: frameSize },
        index === 1 && styles.centerLift,
      ]}
    >
      {earned ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.sparkleOverlay, sparkleStyle]}
        >
          <Svg width={frameSize} height={frameSize} viewBox="0 0 120 120">
            <Circle cx={60} cy={8} r={3.8} fill={colors.brand.mustard} />
            <Circle cx={108} cy={42} r={3.2} fill={colors.neural.active} />
            <Circle cx={94} cy={104} r={3.2} fill={colors.brand.cobalt} />
            <Circle cx={26} cy={104} r={3.2} fill={colors.brand.mustard} />
            <Circle cx={12} cy={42} r={3.2} fill={colors.brand.vermilion} />
          </Svg>
        </Animated.View>
      ) : null}

      <Animated.View style={containerStyle}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <ClipPath id={clipId}>
              <Path d={STAR_PATH} />
            </ClipPath>
          </Defs>

          {/* Subtle solid-colour Bauhaus physical depth slab */}
          <G transform="translate(0, 4)">
            <Path
              d={STAR_PATH}
              fill={earned ? '#C69521' : '#DBD4C7'}
            />
          </G>

          {/* Hollow interior base */}
          <Path d={STAR_PATH} fill={colors.background.surface} />

          {/* Liquid mustard colour rising bottom-to-top clipped inside star outline */}
          <G clipPath={`url(#${clipId})`}>
            <AnimatedRect
              x={0}
              width={100}
              fill={colors.brand.mustard}
              animatedProps={fillRectProps}
            />
            {/* Warm golden sheen on top edge of rising liquid */}
            <AnimatedRect
              x={0}
              width={100}
              height={7}
              fill="#FFF3C4"
              animatedProps={crestRectProps}
            />
          </G>

          {/* Crisp star outline */}
          <Path
            d={STAR_PATH}
            fill="none"
            stroke={earned ? '#9E700B' : '#C6BEB0'}
            strokeWidth={4.2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

interface AnimatedRewardStarsRowProps {
  stars: number;
  maxStars?: number;
  size?: number;
  animate?: boolean;
  initialDelayMs?: number;
  staggerMs?: number;
}

/**
 * Displays 3 prominent hollow custom SVG stars that fill sequentially from
 * left to right with animated bottom-to-top mustard colour.
 */
export function AnimatedRewardStarsRow({
  stars,
  maxStars = 3,
  size = 64,
  animate = true,
  initialDelayMs = 260,
  staggerMs = 360,
}: AnimatedRewardStarsRowProps) {
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <View
      style={styles.row}
      accessibilityRole="text"
      accessibilityLabel={`Earned ${stars} out of ${maxStars} stars`}
    >
      {Array.from({ length: maxStars }, (_, idx) => {
        const starSize = idx === 1 ? Math.round(size * 1.18) : size;
        return (
          <AnimatedRewardStar
            key={idx}
            index={idx}
            earned={idx < stars}
            size={starSize}
            delayMs={initialDelayMs + idx * staggerMs}
            animate={animate}
            reducedMotion={reducedMotion}
          />
        );
      })}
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
  sparkleOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
