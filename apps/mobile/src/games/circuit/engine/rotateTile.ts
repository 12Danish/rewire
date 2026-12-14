import { gridIndex, normalizeOrientation } from './directions';
import {
  CircuitBoardState,
  CircuitMove,
  CircuitPuzzleDefinition,
  Orientation,
} from './types';

export function rotateOrientationClockwise(orientation: Orientation): Orientation {
  return normalizeOrientation(orientation + 1);
}

export function createBoardFromPuzzle(
  puzzle: CircuitPuzzleDefinition
): CircuitBoardState {
  const ordered = new Array(puzzle.rows * puzzle.cols);
  for (const def of puzzle.tiles) {
    ordered[gridIndex(def.row, def.col, puzzle.cols)] = {
      row: def.row,
      col: def.col,
      kind: def.kind,
      orientation: def.initialOrientation,
      fixed: def.fixed,
    };
  }

  return {
    puzzleId: puzzle.puzzleId,
    puzzleVersion: puzzle.puzzleVersion,
    rows: puzzle.rows,
    cols: puzzle.cols,
    sourcePos: { ...puzzle.sourcePos },
    bulbPos: { ...puzzle.bulbPos },
    tiles: ordered,
    moves: [],
    moveCount: 0,
  };
}

export interface RotateTileOutcome {
  board: CircuitBoardState;
  accepted: boolean;
  reason?: 'out_of_bounds' | 'fixed_tile';
}

/**
 * Pure immutable clockwise 90-degree tile rotation.
 * Fixed tiles and out-of-bounds positions are rejected without changing state or moveCount.
 */
export function rotateBoardTile(
  board: CircuitBoardState,
  row: number,
  col: number
): RotateTileOutcome {
  if (row < 0 || row >= board.rows || col < 0 || col >= board.cols) {
    return { board, accepted: false, reason: 'out_of_bounds' };
  }

  const idx = gridIndex(row, col, board.cols);
  const target = board.tiles[idx];
  if (!target || target.fixed) {
    return { board, accepted: false, reason: 'fixed_tile' };
  }

  const nextTiles = board.tiles.slice();
  nextTiles[idx] = {
    ...target,
    orientation: rotateOrientationClockwise(target.orientation),
  };

  return {
    board: {
      ...board,
      tiles: nextTiles,
      moves: [...board.moves, { row, col }],
      moveCount: board.moveCount + 1,
    },
    accepted: true,
  };
}

export function applyMoves(
  initialBoard: CircuitBoardState,
  moves: readonly CircuitMove[]
): { board: CircuitBoardState; invalidMoveIndex: number | null } {
  let current = initialBoard;
  for (let i = 0; i < moves.length; i += 1) {
    const res = rotateBoardTile(current, moves[i].row, moves[i].col);
    if (!res.accepted) {
      return { board: current, invalidMoveIndex: i };
    }
    current = res.board;
  }
  return { board: current, invalidMoveIndex: null };
}
