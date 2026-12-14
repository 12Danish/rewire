import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Easing,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';

import { colors } from '@/theme';
import { projectAllNodes } from '../config/constellationLayouts';
import { getEchoGeometryRadii } from '../config/echoConfig';
import { EchoNodeId, ProjectedEchoNode } from '../engine/types';
import { EchoNode, EchoNodeVisualState } from './EchoNode';

interface EchoBoardProps {
  boardSize: number;
  activeNodeIds: ReadonlySet<EchoNodeId>;
  recalledNodeIds: ReadonlySet<EchoNodeId>;
  hoverNodeId?: EchoNodeId | null;
  errorNodeId?: EchoNodeId | null;
  interactive?: boolean;
  onNodePress?: (node: ProjectedEchoNode) => void;
  /** Optional SVG/animated layer rendered behind the 9 nodes (connections & sparks) */
  connectionLayer?: React.ReactNode;
  /** Optional animated layer rendered above the 9 nodes (finger trail & dissolution particles) */
  overlayLayer?: React.ReactNode;
}

/**
 * Responsive Bauhaus constellation canvas.
 * Uses a single shared coordinate projection (`projectAllNodes`) for background
 * instrumentation, curved paths, nodes, hit zones, and overlays.
 */
export const EchoBoard = React.memo(function EchoBoard({
  boardSize,
  activeNodeIds,
  recalledNodeIds,
  hoverNodeId = null,
  errorNodeId = null,
  interactive = false,
  onNodePress,
  connectionLayer,
  overlayLayer,
}: EchoBoardProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const ambientClock = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      ambientClock.value = 0;
      return;
    }
    ambientClock.value = 0;
    ambientClock.value = withRepeat(
      withTiming(1, { duration: 3600, easing: Easing.linear }),
      -1,
      false
    );
  }, [reducedMotion, ambientClock]);

  const nodes = useMemo(() => projectAllNodes(boardSize), [boardSize]);
  const radii = useMemo(() => getEchoGeometryRadii(boardSize), [boardSize]);
  const center = boardSize / 2;

  return (
    <View
      style={[
        styles.board,
        {
          width: boardSize,
          height: boardSize,
        },
      ]}
    >
      {/* Subtle non-interactive Bauhaus scientific instrumentation guides */}
      <View pointerEvents="none" style={styles.layer}>
        <Svg width={boardSize} height={boardSize} viewBox={`0 0 ${boardSize} ${boardSize}`}>
          <Circle
            cx={center}
            cy={center}
            r={boardSize * 0.43}
            fill="none"
            stroke={colors.border.default}
            strokeOpacity={0.55}
            strokeWidth={1}
            strokeDasharray="4 6"
          />
          <Circle
            cx={center}
            cy={center}
            r={boardSize * 0.25}
            fill="none"
            stroke={colors.border.default}
            strokeOpacity={0.45}
            strokeWidth={1}
          />
          <Line
            x1={boardSize * 0.08}
            y1={center}
            x2={boardSize * 0.92}
            y2={center}
            stroke={colors.border.default}
            strokeOpacity={0.28}
            strokeWidth={1}
          />
          <Line
            x1={center}
            y1={boardSize * 0.08}
            x2={center}
            y2={boardSize * 0.92}
            stroke={colors.border.default}
            strokeOpacity={0.28}
            strokeWidth={1}
          />
        </Svg>
      </View>

      {/* Curved energy pathways & travelling sparks (Milestone B) */}
      {connectionLayer ? (
        <View pointerEvents="none" style={styles.layer}>
          {connectionLayer}
        </View>
      ) : null}

      {/* Nine floating tactile constellation nodes */}
      <View style={styles.layer}>
        {nodes.map((node) => {
          let visualState: EchoNodeVisualState = 'dormant';
          if (errorNodeId === node.id) {
            visualState = 'error';
          } else if (recalledNodeIds.has(node.id)) {
            visualState = 'recalled';
          } else if (activeNodeIds.has(node.id)) {
            visualState = 'active';
          } else if (hoverNodeId === node.id) {
            visualState = 'hover';
          }

          return (
            <EchoNode
              key={node.id}
              node={node}
              visualRadius={radii.visualRadius}
              hitRadius={radii.hitRadius}
              visualState={visualState}
              ambientClock={ambientClock}
              interactive={interactive}
              onPress={onNodePress}
            />
          );
        })}
      </View>

      {/* Elastic finger trail & dissolution particles (Milestone B) */}
      {overlayLayer ? (
        <View pointerEvents="none" style={styles.layer}>
          {overlayLayer}
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  board: {
    position: 'relative',
    alignSelf: 'center',
  },
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
});
