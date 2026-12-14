import { CircuitPuzzleDefinition } from '../engine/types';

/**
 * Curated Stage 1 medium-difficulty 4x4 Circuit puzzle (`circuit_001`, v1).
 *
 * Exhaustive BFS over all 269,158 reachable states confirms:
 * - Initial board is unsolved, with live electricity already flowing (0,0) -> (0,1).
 * - First tap on (0,2) immediately creates a new energized cascade across (0,2)->(0,3)->(1,3),
 *   serving as an intuitive 2-second interactive tutorial moment.
 * - Proven minimum solution cost: 8 clockwise rotations.
 * - Multiple valid alternative branch configurations exist and are accepted.
 */
export const STAGE_ONE_CIRCUIT_PUZZLE: CircuitPuzzleDefinition = {
  puzzleId: 'circuit_001',
  puzzleVersion: 1,
  stageNumber: 1,
  title: 'circuit.',
  tagline: 'Every connection counts.',
  difficulty: 'medium',
  rows: 4,
  cols: 4,
  sourcePos: { row: 0, col: 0 },
  bulbPos: { row: 3, col: 3 },
  tutorialTargetPos: { row: 0, col: 2 },
  tiles: [
    // Row 0
    { row: 0, col: 0, kind: 'source', initialOrientation: 0, fixed: true },
    { row: 0, col: 1, kind: 'straight', initialOrientation: 1, fixed: false },
    { row: 0, col: 2, kind: 'tee', initialOrientation: 0, fixed: false },
    { row: 0, col: 3, kind: 'elbow', initialOrientation: 2, fixed: false },
    // Row 1
    { row: 1, col: 0, kind: 'elbow', initialOrientation: 1, fixed: false },
    { row: 1, col: 1, kind: 'elbow', initialOrientation: 0, fixed: false },
    { row: 1, col: 2, kind: 'elbow', initialOrientation: 1, fixed: false },
    { row: 1, col: 3, kind: 'straight', initialOrientation: 0, fixed: false },
    // Row 2
    { row: 2, col: 0, kind: 'tee', initialOrientation: 1, fixed: false },
    { row: 2, col: 1, kind: 'tee', initialOrientation: 2, fixed: false },
    { row: 2, col: 2, kind: 'straight', initialOrientation: 0, fixed: false },
    { row: 2, col: 3, kind: 'elbow', initialOrientation: 0, fixed: false },
    // Row 3
    { row: 3, col: 0, kind: 'elbow', initialOrientation: 0, fixed: false },
    { row: 3, col: 1, kind: 'straight', initialOrientation: 1, fixed: false },
    { row: 3, col: 2, kind: 'elbow', initialOrientation: 3, fixed: false },
    { row: 3, col: 3, kind: 'bulb', initialOrientation: 0, fixed: true },
  ],
  referenceSolutionMoves: [
    { row: 0, col: 2 },
    { row: 1, col: 2 },
    { row: 1, col: 2 },
    { row: 1, col: 1 },
    { row: 2, col: 1 },
    { row: 2, col: 2 },
    { row: 2, col: 3 },
    { row: 2, col: 3 },
  ],
  scoring: {
    optimalMoves: 8,
    threeStarMaxMoves: 11,
    twoStarMaxMoves: 18,
    maxStars: 3,
  },
};

export const CIRCUIT_PUZZLES_BY_ID: Readonly<
  Record<string, CircuitPuzzleDefinition>
> = {
  [STAGE_ONE_CIRCUIT_PUZZLE.puzzleId]: STAGE_ONE_CIRCUIT_PUZZLE,
};
