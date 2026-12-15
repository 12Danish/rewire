import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import {
  CircuitBoardState,
  ConnectivityResult,
  GridPos,
  hasPort,
  posKey,
} from '@/games/circuit/engine';
import { colors } from '@/theme';

import { CircuitTile } from './CircuitTile';
import { CircuitTutorial } from './CircuitTutorial';

const AnimatedLine = Animated.createAnimatedComponent(Line);

interface CircuitBoardProps {
  board: CircuitBoardState;
  connectivity: ConnectivityResult;
  boardMaxWidth: number;
  boardMaxHeight: number;
  showTutorial: boolean;
  tutorialTargetPos: GridPos;
  interactive: boolean;
  resetToken: number;
  onPressTile: (row: number, col: number, fixed: boolean) => void;
}

const TILE_GAP = 8;
const TILE_DEPTH = 4;

interface BridgeSegment {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  energized: boolean;
}

/**
 * Responsive 4x4 Circuit board hosting ONE shared UI-thread Reanimated `flowClock`
 * and an aligned inter-tile connector bridge layer so electricity visibly travels
 * across tile gaps without disconnecting.
 */
export function CircuitBoard({
  board,
  connectivity,
  boardMaxWidth,
  boardMaxHeight,
  showTutorial,
  tutorialTargetPos,
  interactive,
  resetToken,
  onPressTile,
}: CircuitBoardProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const flowClock = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      flowClock.value = 0;
      return;
    }
    flowClock.value = 0;
    flowClock.value = withRepeat(
      withTiming(1, { duration: 1050, easing: Easing.linear }),
      -1,
      false
    );
  }, [reducedMotion, flowClock]);

  const tileSize = useMemo(() => {
    const availW = Math.max(204, boardMaxWidth - 18) - TILE_GAP * (board.cols - 1);
    const availH =
      Math.max(204, boardMaxHeight - 18) -
      TILE_GAP * (board.rows - 1) -
      TILE_DEPTH * board.rows;
    return Math.max(
      48,
      Math.min(120, Math.floor(Math.min(availW / board.cols, availH / board.rows)))
    );
  }, [boardMaxWidth, boardMaxHeight, board.cols, board.rows]);

  const boardW = tileSize * board.cols + TILE_GAP * (board.cols - 1);
  const rowPitch = tileSize + TILE_DEPTH + TILE_GAP;
  const boardH = rowPitch * board.rows - TILE_GAP;

  // Compute aligned connector bridges between adjacent tiles with reciprocal ports
  const bridges = useMemo<BridgeSegment[]>(() => {
    const segs: BridgeSegment[] = [];
    const colPitch = tileSize + TILE_GAP;

    for (let r = 0; r < board.rows; r += 1) {
      for (let c = 0; c < board.cols; c += 1) {
        const cur = board.tiles[r * board.cols + c];
        if (!cur) continue;
        const curKey = posKey(r, c);
        const curLit = connectivity.energizedTileKeys.has(curKey);

        // East bridge: cur(East=1) <-> right(West=3)
        if (c + 1 < board.cols) {
          const right = board.tiles[r * board.cols + (c + 1)];
          if (
            right &&
            hasPort(cur.kind, cur.orientation, 1) &&
            hasPort(right.kind, right.orientation, 3)
          ) {
            const rightLit = connectivity.energizedTileKeys.has(posKey(r, c + 1));
            const y = r * rowPitch + tileSize / 2;
            const x1 = c * colPitch + tileSize - 2;
            const x2 = (c + 1) * colPitch + 2;
            segs.push({
              key: `h-${r}-${c}`,
              x1,
              y1: y,
              x2,
              y2: y,
              energized: curLit && rightLit,
            });
          }
        }

        // South bridge: cur(South=2) <-> down(North=0)
        if (r + 1 < board.rows) {
          const down = board.tiles[(r + 1) * board.cols + c];
          if (
            down &&
            hasPort(cur.kind, cur.orientation, 2) &&
            hasPort(down.kind, down.orientation, 0)
          ) {
            const downLit = connectivity.energizedTileKeys.has(posKey(r + 1, c));
            const x = c * colPitch + tileSize / 2;
            const y1 = r * rowPitch + tileSize - 2;
            const y2 = (r + 1) * rowPitch + 2;
            segs.push({
              key: `v-${r}-${c}`,
              x1: x,
              y1,
              x2: x,
              y2,
              energized: curLit && downLit,
            });
          }
        }
      }
    }

    return segs;
  }, [board.tiles, board.rows, board.cols, tileSize, rowPitch, connectivity.energizedTileKeys]);

  const bridgePulseProps = useAnimatedProps(() => ({
    strokeDashoffset: -flowClock.value * 18,
  }));

  return (
    <View style={[styles.boardFrame, { width: boardW + 18, height: boardH + 18 }]}>
      <View style={[styles.boardInner, { width: boardW, height: boardH }]}>
        {/* Aligned inter-tile connector bridge layer behind tiles */}
        <View pointerEvents="none" style={styles.bridgeLayer}>
          <Svg width={boardW} height={boardH}>
            {bridges.map((b) => (
              <React.Fragment key={b.key}>
                <Line
                  x1={b.x1}
                  y1={b.y1}
                  x2={b.x2}
                  y2={b.y2}
                  stroke={b.energized ? '#D49F22' : '#CFC8BA'}
                  strokeWidth={Math.round(tileSize * 0.19)}
                  strokeLinecap="butt"
                />
                <Line
                  x1={b.x1}
                  y1={b.y1}
                  x2={b.x2}
                  y2={b.y2}
                  stroke={b.energized ? colors.brand.mustard : '#B5AEA0'}
                  strokeWidth={Math.round(tileSize * 0.12)}
                  strokeLinecap="butt"
                />
                {b.energized && !reducedMotion ? (
                  <AnimatedLine
                    x1={b.x1}
                    y1={b.y1}
                    x2={b.x2}
                    y2={b.y2}
                    stroke="#FFFDF2"
                    strokeWidth={Math.max(3, Math.round(tileSize * 0.05))}
                    strokeLinecap="round"
                    strokeDasharray="6 12"
                    animatedProps={bridgePulseProps}
                  />
                ) : null}
              </React.Fragment>
            ))}
          </Svg>
        </View>

        {/* 4x4 Grid of Memoized Tactile Tiles */}
        <View style={{ gap: TILE_GAP }}>
          {Array.from({ length: board.rows }, (_, r) => (
            <View key={r} style={[styles.gridRow, { gap: TILE_GAP }]}>
              {Array.from({ length: board.cols }, (_, c) => {
                const tile = board.tiles[r * board.cols + c];
                const key = posKey(r, c);
                const isEnergized = connectivity.energizedTileKeys.has(key);
                const entryDir = connectivity.entryDirectionByTile[key] ?? null;
                const isTutTarget =
                  showTutorial &&
                  tutorialTargetPos.row === r &&
                  tutorialTargetPos.col === c;

                return (
                  <CircuitTile
                    key={key}
                    row={tile.row}
                    col={tile.col}
                    kind={tile.kind}
                    orientation={tile.orientation}
                    fixed={tile.fixed}
                    tileSize={tileSize}
                    isEnergized={isEnergized}
                    entryDirection={entryDir}
                    isTutorialTarget={isTutTarget}
                    interactive={interactive}
                    resetToken={resetToken}
                    flowClock={flowClock}
                    reducedMotion={reducedMotion}
                    onPressTile={onPressTile}
                  />
                );
              })}
            </View>
          ))}
        </View>

        {/* Non-blocking 2-second interactive tutorial indicator */}
        <CircuitTutorial
          visible={showTutorial}
          targetPos={tutorialTargetPos}
          tileSize={tileSize}
          gap={TILE_GAP}
          depthHeight={TILE_DEPTH}
          reducedMotion={reducedMotion}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  boardFrame: {
    borderRadius: 20,
    backgroundColor: colors.background.secondary,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  boardInner: {
    position: 'relative',
  },
  bridgeLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
});
