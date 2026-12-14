import React, { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  SharedValue,
  cancelAnimation,
  interpolate,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import {
  REDUCED_TIMELINE_MS,
  TIMELINE_MS,
} from '@/features/awakening/constants';
import { colors } from '@/theme';
import { NEURAL_GRAPH, NeuralEdge, NeuralNode } from './neuralGraph';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface EdgePulseProps {
  edge: NeuralEdge;
  p0x: number;
  p0y: number;
  cx: number;
  cy: number;
  p1x: number;
  p1y: number;
  pathD: string;
  elapsedMs: SharedValue<number>;
  reducedMotion: boolean;
}

function ActiveEdge({
  edge,
  p0x,
  p0y,
  cx,
  cy,
  p1x,
  p1y,
  pathD,
  elapsedMs,
  reducedMotion,
}: EdgePulseProps) {
  const pathProps = useAnimatedProps(() => {
    if (reducedMotion) {
      const opacity = interpolate(
        elapsedMs.value,
        [REDUCED_TIMELINE_MS.NEURAL_START, REDUCED_TIMELINE_MS.NEURAL_START + 600],
        [0, 0.72],
        Extrapolation.CLAMP
      );
      return { opacity };
    }

    const opacity = interpolate(
      elapsedMs.value,
      [edge.startMs, edge.arriveMs],
      [0, 0.78],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  const beadProps = useAnimatedProps(() => {
    if (reducedMotion) {
      return { opacity: 0, cx: p0x, cy: p0y };
    }

    const t = elapsedMs.value;
    if (t < edge.startMs || t > edge.arriveMs + 80) {
      return { opacity: 0, cx: p0x, cy: p0y };
    }

    const u = Math.min(
      1,
      Math.max(0, (t - edge.startMs) / (edge.arriveMs - edge.startMs))
    );
    const inv = 1 - u;
    const bx = inv * inv * p0x + 2 * inv * u * cx + u * u * p1x;
    const by = inv * inv * p0y + 2 * inv * u * cy + u * u * p1y;
    const fadeTail = u > 0.85 ? (1 - u) / 0.15 : 1;

    return {
      cx: bx,
      cy: by,
      opacity: Math.max(0, Math.min(1, fadeTail)) * 0.95,
    };
  });

  return (
    <>
      <AnimatedPath
        d={pathD}
        stroke={colors.neural.active}
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
        animatedProps={pathProps}
      />
      <AnimatedCircle
        r={4}
        fill={colors.neural.active}
        animatedProps={beadProps}
      />
    </>
  );
}

interface ActiveNodeProps {
  node: NeuralNode;
  px: number;
  py: number;
  elapsedMs: SharedValue<number>;
  idlePulse: SharedValue<number>;
  reducedMotion: boolean;
}

function ActiveNode({
  node,
  px,
  py,
  elapsedMs,
  idlePulse,
  reducedMotion,
}: ActiveNodeProps) {
  const haloProps = useAnimatedProps(() => {
    if (reducedMotion) {
      const opacity = interpolate(
        elapsedMs.value,
        [REDUCED_TIMELINE_MS.NEURAL_START, REDUCED_TIMELINE_MS.NEURAL_START + 600],
        [0, 0.18],
        Extrapolation.CLAMP
      );
      return { opacity, r: node.baseRadius * 2.1 };
    }

    const t = elapsedMs.value;
    if (t < node.igniteMs) {
      return { opacity: 0, r: node.baseRadius };
    }

    const popT = Math.min(1, (t - node.igniteMs) / 380);
    const baseHaloOpacity = interpolate(popT, [0, 0.35, 1], [0, 0.34, 0.18]);

    let idleBoost = 0;
    if (t >= TIMELINE_MS.SEQUENCE_COMPLETE && node.isHub) {
      const wave = Math.sin(idlePulse.value + node.id * 1.1);
      idleBoost = Math.max(0, wave) * 0.14;
    }

    return {
      opacity: baseHaloOpacity + idleBoost,
      r: node.baseRadius * (2.0 + idleBoost * 2.5),
    };
  });

  const coreProps = useAnimatedProps(() => {
    if (reducedMotion) {
      const opacity = interpolate(
        elapsedMs.value,
        [REDUCED_TIMELINE_MS.NEURAL_START, REDUCED_TIMELINE_MS.NEURAL_START + 600],
        [0, 1],
        Extrapolation.CLAMP
      );
      return { opacity, r: node.baseRadius };
    }

    const t = elapsedMs.value;
    if (t < node.igniteMs) {
      return { opacity: 0, r: 0.1 };
    }

    const p = Math.min(1, (t - node.igniteMs) / 320);
    const radiusScale = interpolate(
      p,
      [0, 0.4, 1],
      [0.6, 1.45, 1.08],
      Extrapolation.CLAMP
    );

    return {
      opacity: 1,
      r: node.baseRadius * radiusScale,
    };
  });

  return (
    <>
      <AnimatedCircle
        cx={px}
        cy={py}
        fill={colors.neural.active}
        animatedProps={haloProps}
      />
      <AnimatedCircle
        cx={px}
        cy={py}
        fill={colors.neural.active}
        animatedProps={coreProps}
      />
    </>
  );
}

interface NeuralNetworkProps {
  elapsedMs: SharedValue<number>;
  active: boolean;
  reducedMotion: boolean;
}

export function NeuralNetwork({
  elapsedMs,
  active,
  reducedMotion,
}: NeuralNetworkProps) {
  const { width, height } = useWindowDimensions();
  const idlePulse = useSharedValue(0);

  useEffect(() => {
    if (!active || reducedMotion) {
      cancelAnimation(idlePulse);
      return;
    }

    idlePulse.value = 0;
    idlePulse.value = withRepeat(
      withTiming(Math.PI * 2, {
        duration: 2800,
        easing: Easing.linear,
      }),
      -1,
      false
    );

    return () => {
      cancelAnimation(idlePulse);
    };
  }, [active, reducedMotion, idlePulse]);

  const nodeById = new Map(NEURAL_GRAPH.nodes.map((n) => [n.id, n]));

  const projectedEdges = NEURAL_GRAPH.edges.map((edge) => {
    const fromNode = nodeById.get(edge.from)!;
    const toNode = nodeById.get(edge.to)!;
    const p0x = fromNode.nx * width;
    const p0y = fromNode.ny * height;
    const cx = edge.cx * width;
    const cy = edge.cy * height;
    const p1x = toNode.nx * width;
    const p1y = toNode.ny * height;
    const pathD = `M ${p0x.toFixed(1)} ${p0y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p1x.toFixed(1)} ${p1y.toFixed(1)}`;
    return { edge, p0x, p0y, cx, cy, p1x, p1y, pathD };
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height}>
        {/* Dormant Warm Grey Base Network */}
        {projectedEdges.map(({ edge, pathD }) => (
          <Path
            key={`dormant-e-${edge.id}`}
            d={pathD}
            stroke={colors.neural.dormant}
            strokeWidth={1.5}
            strokeLinecap="round"
            opacity={0.58}
            fill="none"
          />
        ))}
        {NEURAL_GRAPH.nodes.map((node) => (
          <Circle
            key={`dormant-n-${node.id}`}
            cx={node.nx * width}
            cy={node.ny * height}
            r={node.baseRadius * 0.85}
            fill={colors.neural.dormant}
            opacity={0.75}
          />
        ))}

        {/* Active Pink BFS Ignition Pathways & Travelling Pulses */}
        {projectedEdges.map((item) => (
          <ActiveEdge
            key={`active-e-${item.edge.id}`}
            edge={item.edge}
            p0x={item.p0x}
            p0y={item.p0y}
            cx={item.cx}
            cy={item.cy}
            p1x={item.p1x}
            p1y={item.p1y}
            pathD={item.pathD}
            elapsedMs={elapsedMs}
            reducedMotion={reducedMotion}
          />
        ))}

        {/* Active Pink Neurons & Halos */}
        {NEURAL_GRAPH.nodes.map((node) => (
          <ActiveNode
            key={`active-n-${node.id}`}
            node={node}
            px={node.nx * width}
            py={node.ny * height}
            elapsedMs={elapsedMs}
            idlePulse={idlePulse}
            reducedMotion={reducedMotion}
          />
        ))}
      </Svg>
    </View>
  );
}
