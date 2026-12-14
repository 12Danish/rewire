import { computeConnectivity } from './connectivity';
import {
  BASE_PORTS,
  isValidOrientation,
  posKey,
} from './directions';
import { applyMoves, createBoardFromPuzzle } from './rotateTile';
import {
  CircuitPuzzleDefinition,
  CircuitValidationResult,
  TileKind,
} from './types';

const VALID_KINDS = new Set<TileKind>([
  'source',
  'bulb',
  'straight',
  'elbow',
  'tee',
]);

export function validatePuzzleDefinition(
  puzzle: CircuitPuzzleDefinition
): CircuitValidationResult {
  const errors: string[] = [];

  if (!puzzle.puzzleId.trim()) {
    errors.push('puzzleId must be non-empty');
  }
  if (puzzle.rows <= 0 || puzzle.cols <= 0) {
    errors.push('Board dimensions must be positive');
  }
  if (puzzle.tiles.length !== puzzle.rows * puzzle.cols) {
    errors.push(
      `Expected ${puzzle.rows * puzzle.cols} tiles, got ${puzzle.tiles.length}`
    );
  }

  const seenPositions = new Set<string>();
  let sourceCount = 0;
  let bulbCount = 0;

  for (const tile of puzzle.tiles) {
    if (
      tile.row < 0 ||
      tile.row >= puzzle.rows ||
      tile.col < 0 ||
      tile.col >= puzzle.cols
    ) {
      errors.push(`Tile at (${tile.row},${tile.col}) is out of bounds`);
      continue;
    }

    const key = posKey(tile.row, tile.col);
    if (seenPositions.has(key)) {
      errors.push(`Duplicate tile position (${tile.row},${tile.col})`);
    }
    seenPositions.add(key);

    if (!VALID_KINDS.has(tile.kind) || BASE_PORTS[tile.kind].length === 0) {
      errors.push(`Invalid tile kind '${String(tile.kind)}' at (${tile.row},${tile.col})`);
    }
    if (!isValidOrientation(tile.initialOrientation)) {
      errors.push(`Invalid orientation at (${tile.row},${tile.col})`);
    }

    if (tile.kind === 'source') {
      sourceCount += 1;
      if (!tile.fixed) errors.push('Source tile must be fixed');
      if (
        tile.row !== puzzle.sourcePos.row ||
        tile.col !== puzzle.sourcePos.col
      ) {
        errors.push('Source tile position does not match sourcePos');
      }
    }

    if (tile.kind === 'bulb') {
      bulbCount += 1;
      if (!tile.fixed) errors.push('Destination bulb tile must be fixed');
      if (tile.row !== puzzle.bulbPos.row || tile.col !== puzzle.bulbPos.col) {
        errors.push('Bulb tile position does not match bulbPos');
      }
    }
  }

  if (sourceCount !== 1) {
    errors.push(`Expected exactly 1 source tile, found ${sourceCount}`);
  }
  if (bulbCount !== 1) {
    errors.push(`Expected exactly 1 bulb tile, found ${bulbCount}`);
  }

  if (puzzle.scoring.threeStarMaxMoves < puzzle.scoring.optimalMoves) {
    errors.push('threeStarMaxMoves cannot be less than optimalMoves');
  }
  if (puzzle.scoring.twoStarMaxMoves < puzzle.scoring.threeStarMaxMoves) {
    errors.push('twoStarMaxMoves cannot be less than threeStarMaxMoves');
  }

  const initialBoard = createBoardFromPuzzle(puzzle);
  const initialConn = computeConnectivity(initialBoard);
  if (initialConn.bulbReached) {
    errors.push('Initial board must not already be solved');
  }

  const refRun = applyMoves(initialBoard, puzzle.referenceSolutionMoves);
  const refConn = computeConnectivity(refRun.board);
  const referenceSolutionValid =
    refRun.invalidMoveIndex === null && refConn.bulbReached;

  if (refRun.invalidMoveIndex !== null) {
    errors.push(
      `Reference solution contains invalid move at index ${refRun.invalidMoveIndex}`
    );
  } else if (!refConn.bulbReached) {
    errors.push('Reference solution does not connect source to bulb');
  }

  return {
    valid: errors.length === 0,
    errors,
    initialSolved: initialConn.bulbReached,
    initialEnergizedCount: initialConn.energizedCount,
    referenceSolutionValid,
    referenceMoveCount: puzzle.referenceSolutionMoves.length,
  };
}
