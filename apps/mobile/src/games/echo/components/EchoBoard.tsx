import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  Easing,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Line } from 'react-native-svg';

import { colors } from '@/theme';
import {
  getProjectedNodeMap,
  projectAllNodes,
} from '../config/constellationLayouts';
import { ECHO_CONFIG, getEchoGeometryRadii } from '../config/echoConfig';
import {
  ECHO_NODE_IDS,
  EchoNodeId,
  ProjectedEchoNode,
} from '../engine/types';
import { EchoFingerTrail } from './EchoFingerTrail';
import { EchoNode, EchoNodeVisualState } from './EchoNode';

interface EchoBoardProps {
  boardSize: number;
  activeNodeIds: ReadonlySet<EchoNodeId>;
  recalledNodeIds: ReadonlySet<EchoNodeId>;
  /** Most recently accepted node during recall (trail anchor when tracing) */
  lastRecalledNodeId?: EchoNodeId | null;
  errorNodeId?: EchoNodeId | null;
  interactive?: boolean;
  onSelectNode?: (nodeId: EchoNodeId) => void;
  /** Optional SVG/animated layer rendered behind the 9 nodes (connections & sparks) */
  connectionLayer?: React.ReactNode;
  /** Optional animated layer rendered above the 9 nodes (dissolution particles, etc.) */
  overlayLayer?: React.ReactNode;
}

/**
 * Responsive Bauhaus constellation canvas with UI-thread continuous tracing,
 * fast-swipe segment-to-circle hit detection, symmetrical magnetic snapping,
 * and discrete tap parity.
 */
export const EchoBoard = React.memo(function EchoBoard({
  boardSize,
  activeNodeIds,
  recalledNodeIds,
  lastRecalledNodeId = null,
  errorNodeId = null,
  interactive = false,
  onSelectNode,
  connectionLayer,
  overlayLayer,
}: EchoBoardProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const ambientClock = useSharedValue(0);
  const [hoverNodeId, setHoverNodeId] = useState<EchoNodeId | null>(null);

  // UI-thread shared values for living elastic finger trail
  const trailVisible = useSharedValue(0);
  const trailAnchorX = useSharedValue(0);
  const trailAnchorY = useSharedValue(0);
  const trailTipX = useSharedValue(0);
  const trailTipY = useSharedValue(0);
  const prevPointerX = useSharedValue(0);
  const prevPointerY = useSharedValue(0);
  const gestureActive = useSharedValue(0);
  const lastHoverIndex = useSharedValue(-1);

  const nodes = useMemo(() => projectAllNodes(boardSize), [boardSize]);
  const nodeMap = useMemo(() => getProjectedNodeMap(boardSize), [boardSize]);
  const radii = useMemo(() => getEchoGeometryRadii(boardSize), [boardSize]);
  const center = boardSize / 2;

  // Flat worklet-friendly coordinate & recalled masks (length 18 & length 9)
  const flatCoords = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i < nodes.length; i += 1) {
      arr.push(nodes[i].x, nodes[i].y);
    }
    return arr;
  }, [nodes]);

  const recalledMask = useSharedValue<number[]>([0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const lastAnchorX = useSharedValue(-1);
  const lastAnchorY = useSharedValue(-1);

  useEffect(() => {
    const mask = ECHO_NODE_IDS.map((id) => (recalledNodeIds.has(id) ? 1 : 0));
    recalledMask.value = mask;
    if (lastRecalledNodeId && nodeMap[lastRecalledNodeId]) {
      lastAnchorX.value = nodeMap[lastRecalledNodeId].x;
      lastAnchorY.value = nodeMap[lastRecalledNodeId].y;
      if (gestureActive.value === 1) {
        trailAnchorX.value = nodeMap[lastRecalledNodeId].x;
        trailAnchorY.value = nodeMap[lastRecalledNodeId].y;
      }
    } else {
      lastAnchorX.value = -1;
      lastAnchorY.value = -1;
    }
  }, [
    recalledNodeIds,
    lastRecalledNodeId,
    nodeMap,
    recalledMask,
    lastAnchorX,
    lastAnchorY,
    gestureActive,
    trailAnchorX,
    trailAnchorY,
  ]);

  // Clear live trail whenever board leaves interactive recall mode
  useEffect(() => {
    if (!interactive) {
      gestureActive.value = 0;
      trailVisible.value = 0;
      lastHoverIndex.value = -1;
      setHoverNodeId(null);
    }
  }, [interactive, gestureActive, trailVisible, lastHoverIndex]);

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

  const emitNodeHit = useCallback(
    (nodeIndex: number) => {
      const id = ECHO_NODE_IDS[nodeIndex];
      if (id && onSelectNode) {
        onSelectNode(id);
      }
    },
    [onSelectNode]
  );

  const emitHoverIndex = useCallback((nodeIndex: number) => {
    setHoverNodeId(nodeIndex >= 0 ? ECHO_NODE_IDS[nodeIndex] ?? null : null);
  }, []);

  const hitRadius = radii.hitRadius;
  const magneticRadius = radii.magneticRadius;
  const maxMagneticPull = ECHO_CONFIG.maxMagneticPull;
  const retractMs = ECHO_CONFIG.trailRetractMs;

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(interactive)
        .minDistance(0)
        .maxPointers(1)
        .onBegin((e) => {
          'worklet';
          const px = e.x;
          const py = e.y;
          prevPointerX.value = px;
          prevPointerY.value = py;

          const mask = recalledMask.value;

          // Find nearest node hit at touch down
          let hitIdx = -1;
          let hitDist = hitRadius;
          for (let i = 0; i < 9; i += 1) {
            const nx = flatCoords[i * 2];
            const ny = flatCoords[i * 2 + 1];
            const d = Math.hypot(px - nx, py - ny);
            if (d <= hitDist) {
              hitDist = d;
              hitIdx = i;
            }
          }

          if (hitIdx >= 0) {
            const hx = flatCoords[hitIdx * 2];
            const hy = flatCoords[hitIdx * 2 + 1];
            if (mask[hitIdx] === 0) {
              // Unvisited node touched: commit immediately and anchor live trail here
              const nextMask = mask.slice();
              nextMask[hitIdx] = 1;
              recalledMask.value = nextMask;
              trailAnchorX.value = hx;
              trailAnchorY.value = hy;
              trailTipX.value = hx;
              trailTipY.value = hy;
              gestureActive.value = 1;
              trailVisible.value = 1;
              scheduleOnRN(emitNodeHit, hitIdx);
              return;
            }
            // Touched an already-accepted node (e.g., resuming drag from last node)
            const ax = lastAnchorX.value >= 0 ? lastAnchorX.value : hx;
            const ay = lastAnchorY.value >= 0 ? lastAnchorY.value : hy;
            trailAnchorX.value = ax;
            trailAnchorY.value = ay;
            trailTipX.value = px;
            trailTipY.value = py;
            gestureActive.value = 1;
            trailVisible.value = 1;
            return;
          }

          // Touch began in open space while a previous node is anchored -> draw from last anchor
          if (lastAnchorX.value >= 0 && lastAnchorY.value >= 0) {
            trailAnchorX.value = lastAnchorX.value;
            trailAnchorY.value = lastAnchorY.value;
            trailTipX.value = px;
            trailTipY.value = py;
            gestureActive.value = 1;
            trailVisible.value = 1;
          } else {
            gestureActive.value = 0;
            trailVisible.value = 0;
          }
        })
        .onUpdate((e) => {
          'worklet';
          const px = e.x;
          const py = e.y;
          const x0 = prevPointerX.value;
          const y0 = prevPointerY.value;
          prevPointerX.value = px;
          prevPointerY.value = py;

          const mask = recalledMask.value;

          // Segment-to-circle intersection sorted chronologically along (x0,y0) -> (px,py)
          const dx = px - x0;
          const dy = py - y0;
          const lenSq = dx * dx + dy * dy;

          const hitIndices: number[] = [];
          const hitTs: number[] = [];
          for (let i = 0; i < 9; i += 1) {
            if (mask[i] === 1) continue;
            const nx = flatCoords[i * 2];
            const ny = flatCoords[i * 2 + 1];
            let t = 0;
            if (lenSq > 0.0001) {
              t = ((nx - x0) * dx + (ny - y0) * dy) / lenSq;
              if (t < 0) t = 0;
              else if (t > 1) t = 1;
            }
            const cx = x0 + t * dx;
            const cy = y0 + t * dy;
            const dist = Math.hypot(nx - cx, ny - cy);
            if (dist <= hitRadius) {
              let pos = hitIndices.length;
              while (pos > 0 && hitTs[pos - 1] > t) {
                pos -= 1;
              }
              hitIndices.splice(pos, 0, i);
              hitTs.splice(pos, 0, t);
            }
          }

          if (hitIndices.length > 0) {
            const nextMask = mask.slice();
            for (let k = 0; k < hitIndices.length; k += 1) {
              const idx = hitIndices[k];
              nextMask[idx] = 1;
              const hx = flatCoords[idx * 2];
              const hy = flatCoords[idx * 2 + 1];
              trailAnchorX.value = hx;
              trailAnchorY.value = hy;
              gestureActive.value = 1;
              trailVisible.value = 1;
              scheduleOnRN(emitNodeHit, idx);
            }
            recalledMask.value = nextMask;
          }

          // Symmetrical anti-spoiler magnetic pull toward nearest unselected candidate node
          const curMask = recalledMask.value;
          let nearestIdx = -1;
          let nearestDist = magneticRadius;
          for (let i = 0; i < 9; i += 1) {
            if (curMask[i] === 1) continue;
            const nx = flatCoords[i * 2];
            const ny = flatCoords[i * 2 + 1];
            const d = Math.hypot(px - nx, py - ny);
            if (d < nearestDist) {
              nearestDist = d;
              nearestIdx = i;
            }
          }

          if (nearestIdx !== lastHoverIndex.value) {
            lastHoverIndex.value = nearestIdx;
            scheduleOnRN(emitHoverIndex, nearestIdx);
          }

          if (gestureActive.value === 1) {
            if (nearestIdx >= 0 && magneticRadius > 0) {
              const nx = flatCoords[nearestIdx * 2];
              const ny = flatCoords[nearestIdx * 2 + 1];
              const prox = 1 - nearestDist / magneticRadius;
              const pull = Math.min(maxMagneticPull, prox * prox * maxMagneticPull);
              trailTipX.value = px + (nx - px) * pull;
              trailTipY.value = py + (ny - py) * pull;
            } else {
              trailTipX.value = px;
              trailTipY.value = py;
            }
          }
        })
        .onFinalize(() => {
          'worklet';
          gestureActive.value = 0;
          trailVisible.value = withTiming(0, {
            duration: retractMs,
            easing: Easing.out(Easing.quad),
          });
          if (lastHoverIndex.value !== -1) {
            lastHoverIndex.value = -1;
            scheduleOnRN(emitHoverIndex, -1);
          }
        }),
    [
      interactive,
      flatCoords,
      hitRadius,
      magneticRadius,
      maxMagneticPull,
      retractMs,
      recalledMask,
      lastAnchorX,
      lastAnchorY,
      prevPointerX,
      prevPointerY,
      gestureActive,
      trailAnchorX,
      trailAnchorY,
      trailTipX,
      trailTipY,
      trailVisible,
      lastHoverIndex,
      emitNodeHit,
      emitHoverIndex,
    ]
  );

  // Discrete tap callback for Web clicks & assistive activation
  const handleDirectNodePress = useCallback(
    (node: ProjectedEchoNode) => {
      if (!interactive || !onSelectNode) return;
      onSelectNode(node.id);
    },
    [interactive, onSelectNode]
  );

  const isWeb = Platform.OS === 'web';

  return (
    <GestureDetector gesture={panGesture}>
      <View
        collapsable={false}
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
          <Svg
            width={boardSize}
            height={boardSize}
            viewBox={`0 0 ${boardSize} ${boardSize}`}
          >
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

        {/* Curved energy pathways & travelling observation spark */}
        {connectionLayer ? (
          <View pointerEvents="none" style={styles.layer}>
            {connectionLayer}
          </View>
        ) : null}

        {/* UI-thread living elastic pink finger trail */}
        <View pointerEvents="none" style={styles.layer}>
          <EchoFingerTrail
            boardSize={boardSize}
            visible={trailVisible}
            anchorX={trailAnchorX}
            anchorY={trailAnchorY}
            tipX={trailTipX}
            tipY={trailTipY}
          />
        </View>

        {/* Nine floating tactile constellation nodes */}
        <View
          pointerEvents={isWeb && interactive ? 'box-none' : 'none'}
          style={styles.layer}
        >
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
                interactive={isWeb && interactive}
                onPress={isWeb ? handleDirectNodePress : undefined}
              />
            );
          })}
        </View>

        {/* Dissolution particles & transient effects */}
        {overlayLayer ? (
          <View pointerEvents="none" style={styles.layer}>
            {overlayLayer}
          </View>
        ) : null}
      </View>
    </GestureDetector>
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
