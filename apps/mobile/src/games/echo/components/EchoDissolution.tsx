import React, { useMemo } from 'react';
import Animated, {
  SharedValue,
  useAnimatedProps,
  useReducedMotion,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { colors } from '@/theme';
import {
  buildCurvedSegment,
  evalQuadraticPoint,
  QuadraticSegmentGeometry,
} from '../config/constellationLayouts';
import { EchoNodeId, ProjectedEchoNode } from '../engine/types';
import { getSegmentBowSign } from './EchoConnection';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface EchoDissolutionProps {
  boardSize: number;
  nodeMap: Readonly<Record<EchoNodeId, ProjectedEchoNode>>;
  sequence: readonly EchoNodeId[];
  /** Shared dissolution clock 0 -> 1 */
  progress: SharedValue<number>;
}

interface DissolveParticleSpec {
  id: number;
  x0: number;
  y0: number;
  dx: number;
  dy: number;
  r: number;
  delay: number;
  color: string;
}

const FadingPath = React.memo(function FadingPath({
  seg,
  progress,
}: {
  seg: QuadraticSegmentGeometry;
  progress: SharedValue<number>;
}) {
  const mainProps = useAnimatedProps(() => {
    const p = Math.max(0, Math.min(1, progress.value));
    const fade = Math.max(0, 1 - p / 0.6);
    return {
      strokeOpacity: fade,
      strokeWidth: 4.5 * Math.max(0.25, fade),
    };
  });

  const haloProps = useAnimatedProps(() => {
    const p = Math.max(0, Math.min(1, progress.value));
    const fade = Math.max(0, 1 - p / 0.5);
    return {
      strokeOpacity: 0.24 * fade,
    };
  });

  return (
    <G>
      <AnimatedPath
        d={seg.pathD}
        fill="none"
        stroke={colors.neural.active}
        strokeWidth={10}
        strokeLinecap="round"
        animatedProps={haloProps}
      />
      <AnimatedPath
        d={seg.pathD}
        fill="none"
        stroke={colors.neural.active}
        strokeLinecap="round"
        animatedProps={mainProps}
      />
    </G>
  );
});

const DissolveParticle = React.memo(function DissolveParticle({
  spec,
  progress,
}: {
  spec: DissolveParticleSpec;
  progress: SharedValue<number>;
}) {
  const props = useAnimatedProps(() => {
    const raw = (progress.value - spec.delay) / (1 - spec.delay);
    const local = Math.max(0, Math.min(1, raw));
    const eased = 1 - (1 - local) * (1 - local);
    const opacity =
      local <= 0.01
        ? 0
        : local < 0.2
          ? local / 0.2
          : Math.max(0, (1 - local) / 0.8);
    return {
      cx: spec.x0 + spec.dx * eased,
      cy: spec.y0 + spec.dy * eased,
      r: spec.r * Math.max(0.35, 1 - local * 0.55),
      opacity: opacity * 0.9,
    };
  });

  return <AnimatedCircle fill={spec.color} animatedProps={props} />;
});

/**
 * Signature memory-dissolution overlay.
 * Fades the observed pink constellation cleanly to zero while 18 bounded
 * geometric particles drift off the curved paths and disappear, leaving zero
 * residual hints before player recall begins.
 */
export const EchoDissolution = React.memo(function EchoDissolution({
  boardSize,
  nodeMap,
  sequence,
  progress,
}: EchoDissolutionProps) {
  const reducedMotion = Boolean(useReducedMotion());

  const segments = useMemo(() => {
    const out: QuadraticSegmentGeometry[] = [];
    for (let i = 0; i < sequence.length - 1; i += 1) {
      const from = nodeMap[sequence[i]];
      const to = nodeMap[sequence[i + 1]];
      if (!from || !to) continue;
      out.push(buildCurvedSegment(from, to, getSegmentBowSign(i)));
    }
    return out;
  }, [sequence, nodeMap]);

  // 18 bounded geometric pink particles sampled evenly across the observed edges
  const particles = useMemo<DissolveParticleSpec[]>(() => {
    if (reducedMotion || segments.length === 0) return [];
    const total = 18;
    const out: DissolveParticleSpec[] = [];
    for (let i = 0; i < total; i += 1) {
      const segIdx = i % segments.length;
      const seg = segments[segIdx];
      const frac = ((Math.floor(i / segments.length) + 0.5) / Math.ceil(total / segments.length));
      const t = Math.max(0.08, Math.min(0.92, frac));
      const pt = evalQuadraticPoint(seg.from, seg.control, seg.to, t);

      // Compute perpendicular outward drift vector
      const vx = seg.to.x - seg.from.x;
      const vy = seg.to.y - seg.from.y;
      const len = Math.max(1, Math.hypot(vx, vy));
      const sign = i % 2 === 0 ? 1 : -1;
      const drift = 10 + (i % 4) * 3.5;
      const jitterAngle = ((i * 37) % 10 - 5) * 0.08;
      const nx = (-vy / len) * sign;
      const ny = (vx / len) * sign;
      const cos = Math.cos(jitterAngle);
      const sin = Math.sin(jitterAngle);
      const dx = (nx * cos - ny * sin) * drift;
      const dy = (nx * sin + ny * cos) * drift;

      out.push({
        id: i,
        x0: pt.x,
        y0: pt.y,
        dx,
        dy,
        r: i % 3 === 0 ? 3.2 : 2.3,
        delay: (i % 6) * 0.045,
        color: i % 3 === 0 ? colors.neural.pulse : colors.neural.active,
      });
    }
    return out;
  }, [reducedMotion, segments]);

  return (
    <Svg
      width={boardSize}
      height={boardSize}
      viewBox={`0 0 ${boardSize} ${boardSize}`}
    >
      {segments.map((seg, idx) => (
        <FadingPath key={`fade-${idx}`} seg={seg} progress={progress} />
      ))}

      {!reducedMotion
        ? particles.map((spec) => (
            <DissolveParticle
              key={spec.id}
              spec={spec}
              progress={progress}
            />
          ))
        : null}
    </Svg>
  );
});
