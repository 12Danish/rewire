import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/theme';

interface ConfettiShowerProps {
  active: boolean;
  durationMs?: number;
}

type ConfettiShape = 'rect' | 'circle' | 'ribbon' | 'square';

interface ParticleSpec {
  id: number;
  xFraction: number;
  driftX: number;
  size: number;
  shape: ConfettiShape;
  color: string;
  speed: number;
  delay: number;
  rotations: number;
}

const BRAND_CONFETTI_COLORS = [
  colors.brand.cobalt,
  colors.brand.mustard,
  colors.neural.active,
  colors.brand.vermilion,
  colors.background.surface,
] as const;

const SHAPES: readonly ConfettiShape[] = ['rect', 'circle', 'ribbon', 'square'];

function buildParticles(count: number): ParticleSpec[] {
  const out: ParticleSpec[] = [];
  for (let i = 0; i < count; i += 1) {
    // Deterministic pseudo-random scatter across upper screen edge
    const seed = Math.sin((i + 1) * 12.9898) * 43758.5453;
    const rand1 = seed - Math.floor(seed);
    const seed2 = Math.sin((i + 1) * 78.233) * 19341.123;
    const rand2 = seed2 - Math.floor(seed2);

    out.push({
      id: i,
      xFraction: 0.04 + (i / count) * 0.92 + (rand1 - 0.5) * 0.04,
      driftX: (rand2 - 0.5) * 76,
      size: 7 + Math.round(rand1 * 6),
      shape: SHAPES[i % SHAPES.length],
      color: BRAND_CONFETTI_COLORS[i % BRAND_CONFETTI_COLORS.length],
      speed: 0.78 + rand2 * 0.45,
      delay: (i % 7) * 0.045,
      rotations: (rand1 > 0.5 ? 1 : -1) * (180 + Math.round(rand2 * 320)),
    });
  }
  return out;
}

const ConfettiPiece = React.memo(function ConfettiPiece({
  spec,
  progress,
  screenW,
  screenH,
}: {
  spec: ParticleSpec;
  progress: SharedValue<number>;
  screenW: number;
  screenH: number;
}) {
  const animStyle = useAnimatedStyle(() => {
    const local = Math.max(0, (progress.value - spec.delay) / (1 - spec.delay));
    const y = -28 + local * screenH * 0.92 * spec.speed;
    const sway = Math.sin(local * Math.PI * 3 + spec.id) * 14;
    const x = spec.xFraction * screenW + spec.driftX * local + sway;
    const opacity = local <= 0 ? 0 : local > 0.78 ? Math.max(0, (1 - local) / 0.22) : 0.94;
    const deg = spec.rotations * local;

    return {
      opacity,
      transform: [
        { translateX: x },
        { translateY: y },
        { rotate: `${deg}deg` },
      ],
    };
  });

  const width =
    spec.shape === 'ribbon'
      ? Math.max(4, Math.round(spec.size * 0.42))
      : spec.shape === 'rect'
        ? Math.round(spec.size * 1.35)
        : spec.size;
  const height =
    spec.shape === 'ribbon'
      ? Math.round(spec.size * 1.85)
      : spec.shape === 'rect'
        ? Math.max(5, Math.round(spec.size * 0.65))
        : spec.size;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.piece,
        {
          width,
          height,
          borderRadius: spec.shape === 'circle' ? width / 2 : 2,
          backgroundColor: spec.color,
          borderWidth: spec.color === colors.background.surface ? 1 : 0,
          borderColor: colors.border.default,
        },
        animStyle,
      ]}
    />
  );
});

/**
 * Single-clock Bauhaus brand confetti shower.
 * Uses 28 bounded particles driven by one Reanimated shared value and unmounts cleanly.
 */
export function ConfettiShower({
  active,
  durationMs = 2300,
}: ConfettiShowerProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [visible, setVisible] = useState(active && !reducedMotion);
  const progress = useSharedValue(0);
  const particles = useMemo(() => buildParticles(28), []);
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    if (!active || reducedMotion) {
      setVisible(false);
      return;
    }

    setVisible(true);
    progress.value = 0;
    progress.value = withTiming(1, {
      duration: durationMs,
      easing: Easing.out(Easing.quad),
    });

    const timer = setTimeout(() => {
      setVisible(false);
    }, durationMs + 120);

    return () => {
      clearTimeout(timer);
    };
  }, [active, reducedMotion, durationMs, progress]);

  if (!visible) return null;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {particles.map((spec) => (
        <ConfettiPiece
          key={spec.id}
          spec={spec}
          progress={progress}
          screenW={width}
          screenH={height}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    zIndex: 20,
  },
  piece: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
