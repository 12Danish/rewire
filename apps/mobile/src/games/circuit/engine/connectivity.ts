import {
  OPPOSITE_DIRECTION,
  getNeighborPos,
  getRotatedPorts,
  gridIndex,
  hasPort,
  posKey,
} from './directions';
import {
  CircuitBoardState,
  ConnectivityResult,
  Direction,
  EnergizedEdge,
  GridPos,
} from './types';

/**
 * Cycle-safe breadth-first electrical traversal starting at `board.sourcePos`.
 * A connection between adjacent tiles is valid strictly when both tiles expose
 * reciprocal ports across their shared edge inside the board bounds.
 */
export function computeConnectivity(
  board: CircuitBoardState
): ConnectivityResult {
  const energizedTileKeys = new Set<string>();
  const energizedEdges: EnergizedEdge[] = [];
  const hopDistances: Record<string, number> = {};
  const entryDirectionByTile: Record<string, Direction | null> = {};
  const outgoingMutable: Record<string, Direction[]> = {};

  const srcKey = posKey(board.sourcePos.row, board.sourcePos.col);
  const srcTile =
    board.tiles[gridIndex(board.sourcePos.row, board.sourcePos.col, board.cols)];

  if (!srcTile) {
    return {
      energizedTileKeys,
      energizedEdges,
      hopDistances,
      entryDirectionByTile,
      outgoingDirectionsByTile: outgoingMutable,
      energizedCount: 0,
      bulbReached: false,
    };
  }

  energizedTileKeys.add(srcKey);
  hopDistances[srcKey] = 0;
  entryDirectionByTile[srcKey] = null;
  outgoingMutable[srcKey] = [];

  const queue: GridPos[] = [{ ...board.sourcePos }];
  const seenUndirectedEdges = new Set<string>();

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curKey = posKey(cur.row, cur.col);
    const curDist = hopDistances[curKey];
    const curTile = board.tiles[gridIndex(cur.row, cur.col, board.cols)];
    if (!curTile) continue;

    const curPorts = getRotatedPorts(curTile.kind, curTile.orientation);
    for (let i = 0; i < curPorts.length; i += 1) {
      const dir = curPorts[i];
      const neighbor = getNeighborPos(cur, dir, board.rows, board.cols);
      if (!neighbor) continue;

      const neighborTile =
        board.tiles[gridIndex(neighbor.row, neighbor.col, board.cols)];
      if (!neighborTile) continue;

      const reciprocalDir = OPPOSITE_DIRECTION[dir];
      if (!hasPort(neighborTile.kind, neighborTile.orientation, reciprocalDir)) {
        continue;
      }

      const neighborKey = posKey(neighbor.row, neighbor.col);
      const edgeId =
        curKey < neighborKey ? `${curKey}|${neighborKey}` : `${neighborKey}|${curKey}`;

      if (!seenUndirectedEdges.has(edgeId)) {
        seenUndirectedEdges.add(edgeId);
        energizedEdges.push({
          from: { ...cur },
          to: { ...neighbor },
          direction: dir,
          hopDistance: curDist,
        });
        if (!outgoingMutable[curKey]) {
          outgoingMutable[curKey] = [];
        }
        outgoingMutable[curKey].push(dir);
      }

      if (!energizedTileKeys.has(neighborKey)) {
        energizedTileKeys.add(neighborKey);
        hopDistances[neighborKey] = curDist + 1;
        entryDirectionByTile[neighborKey] = reciprocalDir;
        outgoingMutable[neighborKey] = [];
        queue.push(neighbor);
      }
    }
  }

  const bulbKey = posKey(board.bulbPos.row, board.bulbPos.col);

  return {
    energizedTileKeys,
    energizedEdges,
    hopDistances,
    entryDirectionByTile,
    outgoingDirectionsByTile: outgoingMutable,
    energizedCount: energizedTileKeys.size,
    bulbReached: energizedTileKeys.has(bulbKey),
  };
}

export function isPuzzleSolved(board: CircuitBoardState): boolean {
  return computeConnectivity(board).bulbReached;
}
