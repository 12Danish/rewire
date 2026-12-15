import React, { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  SharedValue,
  cancelAnimation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import {
  REDUCED_TIMELINE_MS,
  TIMELINE_MS,
} from '@/features/awakening/constants';
import { colors } from '@/theme';
import {
  ALL_CORTICAL_PATHS,
  BRAIN_CENTER_SPARK,
  BRAIN_VIEWBOX,
  CorticalPathSpec,
} from './corticalBrainPaths';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface CorticalBrainProps {
  elapsedMs: SharedValue<number>;
  active: boolean;
  reducedMotion: boolean;
  maxHeight?: number;
}

function CorticalRevealPath({
  spec,
  elapsedMs,
  idleClock,
  reducedMotion,
  pulseIndex,
}: {
  spec: CorticalPathSpec;
  elapsedMs: SharedValue<number>;
  idleClock: SharedValue<number>;
  reducedMotion: boolean;
  pulseIndex: number;
}) {
  const startMs = TIMELINE_MS.NEURAL_IGNITE_START + spec.startOffsetMs;
  const endMs = startMs + spec.durationMs;

  // 1. Progressive Noodle Pink stroke reveal along the curved fold
  const revealProps = useAnimatedProps(() => {
    if (reducedMotion) {
      const opacity = interpolate(
        elapsedMs.value,
        [REDUCED_TIMELINE_MS.NEURAL_START, REDUCED_TIMELINE_MS.NEURAL_START + 600],
        [0, 1],
        Extrapolation.CLAMP
      );
      return {
        strokeDashoffset: 0,
        opacity,
      };
    }

    const t = elapsedMs.value;
    if (t < startMs) {
      return {
        strokeDashoffset: spec.length,
        opacity: 0,
      };
    }

    const p = Math.min(1, (t - startMs) / spec.durationMs);
    const eased = Easing.out(Easing.cubic)(p);
    const dashOffset = spec.length * (1 - eased);

    // Subtle asynchronous idle opacity shimmer once main awakening completes
    let idleOpacity = 1;
    if (t >= TIMELINE_MS.SEQUENCE_COMPLETE) {
      const wave = Math.sin(idleClock.value + pulseIndex * 1.35);
      idleOpacity = 0.88 + (wave * 0.5 + 0.5) * 0.12;
    }

    return {
      strokeDashoffset: dashOffset,
      opacity: idleOpacity,
    };
  });

  // 2. Saturated pink travelling dash along primary pathways (during wave + calm idle)
  const signalDashProps = useAnimatedProps(() => {
    if (reducedMotion || !spec.carryPulse) {
      return { strokeDashoffset: 24, opacity: 0 };
    }

    const t = elapsedMs.value;

    // Initial wave electrical dash sweep
    if (t >= startMs && t <= endMs + 140) {
      const p = Math.min(1, (t - startMs) / spec.durationMs);
      const dashLen = 22;
      const offset = dashLen - p * (spec.length + dashLen);
      const op = interpolate(p, [0, 0.12, 0.82, 1], [0, 0.95, 0.9, 0]);
      return {
        strokeDashoffset: offset,
        opacity: op,
      };
    }

    // Restrained, asynchronous idle electrical pulses post-13s
    if (t >= TIMELINE_MS.SEQUENCE_COMPLETE) {
      const cycle = ((idleClock.value / (Math.PI * 2)) + pulseIndex * 0.27) % 1;
      // Active for 32% of each slow cycle so only 2-3 pathways pulse calmly at once
      if (cycle < 0.32) {
        const u = cycle / 0.32;
        const dashLen = 22;
        const offset = dashLen - u * (spec.length + dashLen);
        const op = interpolate(u, [0, 0.2, 0.75, 1], [0, 0.75, 0.7, 0]);
        return {
          strokeDashoffset: offset,
          opacity: op,
        };
      }
    }

    return { strokeDashoffset: 24, opacity: 0 };
  });

  return (
    <>
      <AnimatedPath
        d={spec.d}
        stroke={colors.neural.active}
        strokeWidth={spec.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={[spec.length, spec.length]}
        fill="none"
        animatedProps={revealProps}
      />
      {spec.carryPulse ? (
        <AnimatedPath
          d={spec.d}
          stroke={colors.neural.pulse}
          strokeWidth={spec.strokeWidth + 0.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={[22, spec.length + 40]}
          fill="none"
          animatedProps={signalDashProps}
        />
      ) : null}
    </>
  );
}

function TravellingSparkBead({
  spec,
  elapsedMs,
  idleClock,
  reducedMotion,
  pulseIndex,
}: {
  spec: CorticalPathSpec;
  elapsedMs: SharedValue<number>;
  idleClock: SharedValue<number>;
  reducedMotion: boolean;
  pulseIndex: number;
}) {
  const samples = spec.samples;
  const startMs = TIMELINE_MS.NEURAL_IGNITE_START + spec.startOffsetMs;
  const endMs = startMs + spec.durationMs;

  const beadProps = useAnimatedProps(() => {
    if (reducedMotion || !samples || samples.length < 2) {
      return { cx: 160, cy: 178, opacity: 0 };
    }

    const t = elapsedMs.value;
    let progress = -1;
    let fade = 0;

    if (t >= startMs && t <= endMs) {
      progress = (t - startMs) / spec.durationMs;
      fade = interpolate(progress, [0, 0.1, 0.85, 1], [0, 1, 1, 0]);
    } else if (t >= TIMELINE_MS.SEQUENCE_COMPLETE) {
      const cycle = ((idleClock.value / (Math.PI * 2)) + pulseIndex * 0.27) % 1;
      if (cycle < 0.32) {
        progress = cycle / 0.32;
        fade = interpolate(progress, [0, 0.15, 0.8, 1], [0, 0.72, 0.65, 0]);
      }
    }

    if (progress < 0) {
      return { cx: samples[0][0], cy: samples[0][1], opacity: 0 };
    }

    const maxIdx = samples.length - 1;
    const fIdx = Math.min(maxIdx, Math.max(0, progress * maxIdx));
    const idx = Math.min(maxIdx - 1, Math.floor(fIdx));
    const frac = fIdx - idx;

    const p0 = samples[idx];
    const p1 = samples[idx + 1];

    return {
      cx: p0[0] + (p1[0] - p0[0]) * frac,
      cy: p0[1] + (p1[1] - p0[1]) * frac,
      opacity: fade,
    };
  });

  return (
    <AnimatedCircle
      r={2.8}
      fill={colors.neural.pulse}
      animatedProps={beadProps}
    />
  );
}

const PULSE_BEAD_PATHS = ALL_CORTICAL_PATHS.filter(
  (p) => p.carryPulse && p.samples && p.samples.length > 1
).slice(0, 8);

export function CorticalBrain({
  elapsedMs,
  active,
  reducedMotion,
  maxHeight,
}: CorticalBrainProps) {
  const { width, height } = useWindowDimensions();
  const idleClock = useSharedValue(0);

  useEffect(() => {
    if (!active || reducedMotion) {
      cancelAnimation(idleClock);
      return;
    }

    idleClock.value = 0;
    idleClock.value = withRepeat(
      withTiming(Math.PI * 2, {
        duration: 4200,
        easing: Easing.linear,
      }),
      -1,
      false
    );

    return () => {
      cancelAnimation(idleClock);
    };
  }, [active, reducedMotion, idleClock]);

  // Scale organically from compact phones (~210px) up to commanding iPad hero (~520px)
  const aspect = BRAIN_VIEWBOX.height / BRAIN_VIEWBOX.width;
  const availableH = maxHeight ?? height * 0.56;
  const isTablet = width >= 600;
  const widthCap = isTablet ? Math.min(width * 0.62, 520) : Math.min(width * 0.83, 360);
  const targetWidth = Math.min(widthCap, availableH / aspect);
  const svgWidth = Math.max(170, Math.round(targetWidth));
  const svgHeight = Math.round(svgWidth * aspect);

  // Central seed spark (~8.3s equivalent -> NEURAL_IGNITE_START + 220ms)
  const sparkStart = TIMELINE_MS.NEURAL_IGNITE_START + 200;
  const sparkHaloProps = useAnimatedProps(() => {
    if (reducedMotion) {
      return { opacity: 0, r: 6 };
    }
    const t = elapsedMs.value;
    if (t < sparkStart || t > sparkStart + 1100) {
      return { opacity: 0, r: 6 };
    }
    const p = (t - sparkStart) / 1100;
    return {
      r: interpolate(p, [0, 0.35, 1], [4, 16, 22]),
      opacity: interpolate(p, [0, 0.25, 0.7, 1], [0, 0.3, 0.16, 0]),
    };
  });

  const sparkCoreProps = useAnimatedProps(() => {
    if (reducedMotion) {
      return { opacity: 0, r: 3 };
    }
    const t = elapsedMs.value;
    if (t < sparkStart || t > sparkStart + 950) {
      return { opacity: 0, r: 3 };
    }
    const p = (t - sparkStart) / 950;
    return {
      r: interpolate(p, [0, 0.25, 1], [1.5, 5.2, 2.4]),
      opacity: interpolate(p, [0, 0.18, 0.75, 1], [0, 1, 0.8, 0]),
    };
  });

  // Very calm breathing scale post-awakening (no rotation or distortion)
  const breathStyle = useAnimatedStyle(() => {
    if (reducedMotion || elapsedMs.value < TIMELINE_MS.SEQUENCE_COMPLETE) {
      return { transform: [{ scale: 1 }] };
    }
    const breath = 1 + Math.sin(idleClock.value) * 0.008;
    return { transform: [{ scale: breath }] };
  });

  let pulseIdx = 0;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.wrapper, breathStyle]}
    >
      <View style={{ width: svgWidth, height: svgHeight }}>
        <Svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${BRAIN_VIEWBOX.width} ${BRAIN_VIEWBOX.height}`}
        >
          {/* 1. Complete Dormant Brain in Muted Warm Grey */}
          <G>
            {ALL_CORTICAL_PATHS.map((spec) => (
              <Path
                key={`dormant-${spec.id}`}
                d={spec.d}
                stroke={colors.neural.dormant}
                strokeWidth={spec.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
          </G>

          {/* 2. Progressive Noodle Pink Stroke Reveal + Travelling Dash Signals */}
          <G>
            {ALL_CORTICAL_PATHS.map((spec) => {
              const idx = spec.carryPulse ? pulseIdx++ : 0;
              return (
                <CorticalRevealPath
                  key={`active-${spec.id}`}
                  spec={spec}
                  elapsedMs={elapsedMs}
                  idleClock={idleClock}
                  reducedMotion={reducedMotion}
                  pulseIndex={idx}
                />
              );
            })}
          </G>

          {/* 3. Small Saturated Pink Travelling Signal Particles Along Curved Paths */}
          <G>
            {PULSE_BEAD_PATHS.map((spec, idx) => (
              <TravellingSparkBead
                key={`bead-${spec.id}`}
                spec={spec}
                elapsedMs={elapsedMs}
                idleClock={idleClock}
                reducedMotion={reducedMotion}
                pulseIndex={idx}
              />
            ))}
          </G>

          {/* 4. Initial Central Spark */}
          <AnimatedCircle
            cx={BRAIN_CENTER_SPARK.x}
            cy={BRAIN_CENTER_SPARK.y}
            fill={colors.neural.active}
            animatedProps={sparkHaloProps}
          />
          <AnimatedCircle
            cx={BRAIN_CENTER_SPARK.x}
            cy={BRAIN_CENTER_SPARK.y}
            fill={colors.neural.pulse}
            animatedProps={sparkCoreProps}
          />
        </Svg>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
