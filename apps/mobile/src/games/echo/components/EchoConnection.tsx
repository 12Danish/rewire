import React, { useEffect, useMemo } from 'react';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { colors } from '@/theme';
import {
  buildCurvedSegment,
  QuadraticSegmentGeometry,
} from '../config/constellationLayouts';
import { EchoNodeId, ProjectedEchoNode } from '../engine/types';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface ActiveTravelSegment {
  fromId: EchoNodeId;
  toId: EchoNodeId;
  bowSign: 1 | -1;
  progress: SharedValue<number>;
}

interface EchoConnectionProps {
  boardSize: number;
  nodeMap: Readonly<Record<EchoNodeId, ProjectedEchoNode>>;
  /** Ordered sequence of connected nodes whose edges are fully committed */
  connectedNodes: readonly EchoNodeId[];
  /** Currently animating observation signal edge, or null */
  activeTravel?: ActiveTravelSegment | null;
  /** Optional vermilion edge drawn briefly when an incorrect node is selected */
  errorEdge?: { fromId: EchoNodeId; toId: EchoNodeId } | null;
  /** Triggers coordinated energy sweep & 12 bounded sparkles on round success */
  celebrating?: boolean;
}

export function getSegmentBowSign(edgeIndex: number): 1 | -1 {
  return edgeIndex % 2 === 0 ? 1 : -1;
}

const TravellingSignalSegment = React.memo(function TravellingSignalSegment({
  seg,
  progress,
  reducedMotion,
}: {
  seg: QuadraticSegmentGeometry;
  progress: SharedValue<number>;
  reducedMotion: boolean;
}) {
  const dashLen = Math.max(1, seg.lengthEstimate + 14);

  const pathAnimatedProps = useAnimatedProps(() => {
    const p = Math.max(0, Math.min(1, progress.value));
    return {
      strokeDashoffset: dashLen * (1 - p),
    };
  });

  const sparkOuterProps = useAnimatedProps(() => {
    const t = Math.max(0, Math.min(1, progress.value));
    const u = 1 - t;
    const x = u * u * seg.from.x + 2 * u * t * seg.control.x + t * t * seg.to.x;
    const y = u * u * seg.from.y + 2 * u * t * seg.control.y + t * t * seg.to.y;
    const opacity = t > 0.02 && t < 0.99 ? 0.95 : 0;
    return {
      cx: x,
      cy: y,
      opacity,
    };
  });

  const sparkCoreProps = useAnimatedProps(() => {
    const t = Math.max(0, Math.min(1, progress.value));
    const u = 1 - t;
    const x = u * u * seg.from.x + 2 * u * t * seg.control.x + t * t * seg.to.x;
    const y = u * u * seg.from.y + 2 * u * t * seg.control.y + t * t * seg.to.y;
    const opacity = t > 0.02 && t < 0.99 ? 1 : 0;
    return {
      cx: x,
      cy: y,
      opacity,
    };
  });

  if (reducedMotion) {
    return (
      <G>
        <Path
          d={seg.pathD}
          fill="none"
          stroke={colors.neural.active}
          strokeOpacity={0.22}
          strokeWidth={9}
          strokeLinecap="round"
        />
        <Path
          d={seg.pathD}
          fill="none"
          stroke={colors.neural.active}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
      </G>
    );
  }

  return (
    <G>
      {/* Translucent pink energy aura revealing progressively behind spark */}
      <AnimatedPath
        d={seg.pathD}
        fill="none"
        stroke={colors.neural.active}
        strokeOpacity={0.24}
        strokeWidth={10.5}
        strokeLinecap="round"
        strokeDasharray={`${dashLen} ${dashLen}`}
        animatedProps={pathAnimatedProps}
      />
      {/* Main living pink filament */}
      <AnimatedPath
        d={seg.pathD}
        fill="none"
        stroke={colors.neural.active}
        strokeWidth={4.5}
        strokeLinecap="round"
        strokeDasharray={`${dashLen} ${dashLen}`}
        animatedProps={pathAnimatedProps}
      />
      {/* Luminous pale-pink inner core */}
      <AnimatedPath
        d={seg.pathD}
        fill="none"
        stroke="#FFF0F5"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeDasharray={`${dashLen} ${dashLen}`}
        animatedProps={pathAnimatedProps}
      />
      {/* Travelling pink energy spark */}
      <AnimatedCircle
        r={7.5}
        fill={colors.neural.pulse}
        animatedProps={sparkOuterProps}
      />
      <AnimatedCircle
        r={3.2}
        fill="#FFFFFF"
        animatedProps={sparkCoreProps}
      />
    </G>
  );
});

interface SparkleSpec {
  id: number;
  cx: number;
  cy: number;
  dx: number;
  dy: number;
  r: number;
  color: string;
}

const CelebrationSparkle = React.memo(function CelebrationSparkle({
  spec,
  pulse,
}: {
  spec: SparkleSpec;
  pulse: SharedValue<number>;
}) {
  const props = useAnimatedProps(() => {
    const p = Math.max(0, Math.min(1, pulse.value));
    const opacity = p < 0.25 ? p / 0.25 : Math.max(0, (1 - p) / 0.75);
    return {
      cx: spec.cx + spec.dx * p,
      cy: spec.cy + spec.dy * p,
      opacity: opacity * 0.92,
    };
  });

  return <AnimatedCircle r={spec.r} fill={spec.color} animatedProps={props} />;
});

/**
 * Renders curved Noodle-pink electrical pathways between constellation nodes,
 * the active travelling observation spark, error vermilion strokes, and the
 * coordinated constellation awakening pulse on round success.
 */
export const EchoConnection = React.memo(function EchoConnection({
  boardSize,
  nodeMap,
  connectedNodes,
  activeTravel = null,
  errorEdge = null,
  celebrating = false,
}: EchoConnectionProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const celebrationPulse = useSharedValue(0);

  useEffect(() => {
    if (!celebrating) {
      celebrationPulse.value = 0;
      return;
    }
    if (reducedMotion) {
      celebrationPulse.value = 0.5;
      return;
    }
    celebrationPulse.value = 0;
    celebrationPulse.value = withSequence(
      withTiming(1, { duration: 920, easing: Easing.out(Easing.cubic) })
    );
  }, [celebrating, reducedMotion, celebrationPulse]);

  const staticSegments = useMemo(() => {
    const segs: QuadraticSegmentGeometry[] = [];
    for (let i = 0; i < connectedNodes.length - 1; i += 1) {
      const from = nodeMap[connectedNodes[i]];
      const to = nodeMap[connectedNodes[i + 1]];
      if (!from || !to) continue;
      segs.push(buildCurvedSegment(from, to, getSegmentBowSign(i)));
    }
    return segs;
  }, [connectedNodes, nodeMap]);

  const activeTravelGeo = useMemo(() => {
    if (!activeTravel) return null;
    const from = nodeMap[activeTravel.fromId];
    const to = nodeMap[activeTravel.toId];
    if (!from || !to) return null;
    return buildCurvedSegment(from, to, activeTravel.bowSign);
  }, [activeTravel, nodeMap]);

  const errorGeo = useMemo(() => {
    if (!errorEdge) return null;
    const from = nodeMap[errorEdge.fromId];
    const to = nodeMap[errorEdge.toId];
    if (!from || !to) return null;
    return buildCurvedSegment(from, to, 1);
  }, [errorEdge, nodeMap]);

  // 12 bounded deterministic Bauhaus geometric sparkles around restored nodes
  const sparkles = useMemo<SparkleSpec[]>(() => {
    if (!celebrating || connectedNodes.length === 0) return [];
    const out: SparkleSpec[] = [];
    const palette = [
      colors.neural.pulse,
      colors.brand.mustard,
      colors.brand.cobalt,
      colors.neural.active,
    ];
    for (let i = 0; i < 12; i += 1) {
      const node = nodeMap[connectedNodes[i % connectedNodes.length]];
      if (!node) continue;
      const angle = (i * 2.399963) % (Math.PI * 2); // golden angle scatter
      const dist = 22 + (i % 3) * 10;
      out.push({
        id: i,
        cx: node.x,
        cy: node.y,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
        r: i % 3 === 0 ? 3.4 : 2.5,
        color: palette[i % palette.length],
      });
    }
    return out;
  }, [celebrating, connectedNodes, nodeMap]);

  const pulseHaloProps = useAnimatedProps(() => {
    const p = celebrationPulse.value;
    const wave = Math.sin(p * Math.PI);
    return {
      strokeOpacity: 0.24 + wave * 0.34,
      strokeWidth: 10 + wave * 5,
    };
  });

  return (
    <Svg
      width={boardSize}
      height={boardSize}
      viewBox={`0 0 ${boardSize} ${boardSize}`}
    >
      {/* Committed pink energy edges */}
      {staticSegments.map((seg, idx) => (
        <G key={`edge-${idx}`}>
          {celebrating && !reducedMotion ? (
            <AnimatedPath
              d={seg.pathD}
              fill="none"
              stroke={colors.neural.pulse}
              strokeLinecap="round"
              animatedProps={pulseHaloProps}
            />
          ) : (
            <Path
              d={seg.pathD}
              fill="none"
              stroke={colors.neural.active}
              strokeOpacity={0.24}
              strokeWidth={10}
              strokeLinecap="round"
            />
          )}
          <Path
            d={seg.pathD}
            fill="none"
            stroke={celebrating ? colors.neural.pulse : colors.neural.active}
            strokeWidth={4.5}
            strokeLinecap="round"
          />
          <Path
            d={seg.pathD}
            fill="none"
            stroke="#FFF0F5"
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </G>
      ))}

      {/* Active observation travelling signal */}
      {activeTravel && activeTravelGeo ? (
        <TravellingSignalSegment
          seg={activeTravelGeo}
          progress={activeTravel.progress}
          reducedMotion={reducedMotion}
        />
      ) : null}

      {/* Vermilion error segment on incorrect selection */}
      {errorGeo ? (
        <G>
          <Path
            d={errorGeo.pathD}
            fill="none"
            stroke={colors.brand.vermilion}
            strokeOpacity={0.26}
            strokeWidth={10}
            strokeLinecap="round"
          />
          <Path
            d={errorGeo.pathD}
            fill="none"
            stroke={colors.brand.vermilion}
            strokeWidth={4.2}
            strokeLinecap="round"
            strokeDasharray="6 6"
          />
        </G>
      ) : null}

      {/* Bounded geometric celebration sparkles */}
      {celebrating && !reducedMotion
        ? sparkles.map((spec) => (
            <CelebrationSparkle
              key={spec.id}
              spec={spec}
              pulse={celebrationPulse}
            />
          ))
        : null}
    </Svg>
  );
});
