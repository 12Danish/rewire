import {
  applyMoves,
  computeConnectivity,
  createBoardFromPuzzle,
  getNeighborPos,
  getRotatedPorts,
  hasPort,
  isPuzzleSolved,
  posKey,
  rotateBoardTile,
  rotateOrientationClockwise,
  scoreCircuitCompletion,
  validatePuzzleDefinition,
} from '../index';
import { CircuitPuzzleDefinition } from '../types';
import { STAGE_ONE_CIRCUIT_PUZZLE } from '../../puzzles/stageOnePuzzle';
import {
  assertDeepEqual,
  assertEqual,
  runSuite,
} from '../../../core/__tests__/testRunner';

runSuite('CircuitEngine', [
  {
    name: 'orientation wrapping and rotated ports for every tile kind',
    run: () => {
      assertEqual(rotateOrientationClockwise(0), 1);
      assertEqual(rotateOrientationClockwise(1), 2);
      assertEqual(rotateOrientationClockwise(2), 3);
      assertEqual(rotateOrientationClockwise(3), 0);

      assertDeepEqual(getRotatedPorts('straight', 0), [0, 2]);
      assertDeepEqual(getRotatedPorts('straight', 1), [1, 3]);
      assertDeepEqual(getRotatedPorts('straight', 2), [2, 0]);
      assertDeepEqual(getRotatedPorts('straight', 3), [3, 1]);

      assertDeepEqual(getRotatedPorts('elbow', 0), [0, 1]);
      assertDeepEqual(getRotatedPorts('elbow', 1), [1, 2]);
      assertDeepEqual(getRotatedPorts('elbow', 2), [2, 3]);
      assertDeepEqual(getRotatedPorts('elbow', 3), [3, 0]);

      assertDeepEqual(getRotatedPorts('tee', 0), [0, 1, 2]);
      assertDeepEqual(getRotatedPorts('tee', 1), [1, 2, 3]);
      assertDeepEqual(getRotatedPorts('tee', 2), [2, 3, 0]);
      assertDeepEqual(getRotatedPorts('tee', 3), [3, 0, 1]);

      assertEqual(hasPort('source', 0, 1), true);
      assertEqual(hasPort('source', 0, 2), false);
      assertEqual(hasPort('bulb', 0, 0), true);
      assertEqual(hasPort('bulb', 0, 3), false);
    },
  },
  {
    name: 'board boundary checks prevent wrap-around connections',
    run: () => {
      assertEqual(getNeighborPos({ row: 0, col: 0 }, 0, 4, 4), null);
      assertEqual(getNeighborPos({ row: 0, col: 0 }, 3, 4, 4), null);
      assertDeepEqual(getNeighborPos({ row: 0, col: 0 }, 1, 4, 4), {
        row: 0,
        col: 1,
      });
      assertEqual(getNeighborPos({ row: 3, col: 3 }, 1, 4, 4), null);
      assertEqual(getNeighborPos({ row: 3, col: 3 }, 2, 4, 4), null);
    },
  },
  {
    name: 'fixed terminals and out-of-bounds taps are rejected without incrementing moves',
    run: () => {
      const board = createBoardFromPuzzle(STAGE_ONE_CIRCUIT_PUZZLE);

      const srcTap = rotateBoardTile(board, 0, 0);
      assertEqual(srcTap.accepted, false);
      assertEqual(srcTap.reason, 'fixed_tile');
      assertEqual(srcTap.board.moveCount, 0);

      const bulbTap = rotateBoardTile(board, 3, 3);
      assertEqual(bulbTap.accepted, false);
      assertEqual(bulbTap.reason, 'fixed_tile');
      assertEqual(bulbTap.board.moveCount, 0);

      const oobTap = rotateBoardTile(board, -1, 2);
      assertEqual(oobTap.accepted, false);
      assertEqual(oobTap.reason, 'out_of_bounds');
      assertEqual(oobTap.board.moveCount, 0);
    },
  },
  {
    name: 'curated Stage 1 puzzle passes validation and has live initial partial flow',
    run: () => {
      const validation = validatePuzzleDefinition(STAGE_ONE_CIRCUIT_PUZZLE);
      assertEqual(validation.valid, true, validation.errors.join('; '));
      assertEqual(validation.initialSolved, false);
      assertEqual(validation.initialEnergizedCount, 2);
      assertEqual(validation.referenceSolutionValid, true);
      assertEqual(validation.referenceMoveCount, 8);

      const initialBoard = createBoardFromPuzzle(STAGE_ONE_CIRCUIT_PUZZLE);
      const conn = computeConnectivity(initialBoard);
      assertEqual(conn.bulbReached, false);
      assertEqual(conn.energizedTileKeys.has(posKey(0, 0)), true);
      assertEqual(conn.energizedTileKeys.has(posKey(0, 1)), true);
      assertEqual(conn.energizedTileKeys.has(posKey(0, 2)), false);
      assertEqual(conn.hopDistances[posKey(0, 0)], 0);
      assertEqual(conn.hopDistances[posKey(0, 1)], 1);
      assertEqual(conn.entryDirectionByTile[posKey(0, 1)], 3);
    },
  },
  {
    name: 'tutorial tap on (0,2) expands energized network and breaking (0,1) disconnects it',
    run: () => {
      const initialBoard = createBoardFromPuzzle(STAGE_ONE_CIRCUIT_PUZZLE);

      const afterTutorial = rotateBoardTile(initialBoard, 0, 2);
      assertEqual(afterTutorial.accepted, true);
      assertEqual(afterTutorial.board.moveCount, 1);

      const connAfter = computeConnectivity(afterTutorial.board);
      assertEqual(connAfter.energizedTileKeys.has(posKey(0, 2)), true);
      assertEqual(connAfter.energizedTileKeys.has(posKey(0, 3)), true);
      assertEqual(connAfter.energizedTileKeys.has(posKey(1, 3)), true);
      assertEqual(connAfter.bulbReached, false);

      const broken = rotateBoardTile(afterTutorial.board, 0, 1);
      const connBroken = computeConnectivity(broken.board);
      assertEqual(connBroken.energizedCount, 1);
      assertEqual(connBroken.energizedTileKeys.has(posKey(0, 0)), true);
      assertEqual(connBroken.energizedTileKeys.has(posKey(0, 1)), false);
      assertEqual(connBroken.energizedTileKeys.has(posKey(0, 2)), false);
    },
  },
  {
    name: 'reference 8-move solution and alternative 9-move solution both solve Stage 1',
    run: () => {
      const initialBoard = createBoardFromPuzzle(STAGE_ONE_CIRCUIT_PUZZLE);

      const refRun = applyMoves(
        initialBoard,
        STAGE_ONE_CIRCUIT_PUZZLE.referenceSolutionMoves
      );
      assertEqual(refRun.invalidMoveIndex, null);
      assertEqual(refRun.board.moveCount, 8);
      assertEqual(isPuzzleSolved(refRun.board), true);

      const altMoves = [
        { row: 0, col: 2 },
        { row: 1, col: 2 },
        { row: 1, col: 2 },
        { row: 1, col: 1 },
        { row: 2, col: 1 },
        { row: 2, col: 1 },
        { row: 2, col: 2 },
        { row: 2, col: 3 },
        { row: 2, col: 3 },
      ];
      const altRun = applyMoves(initialBoard, altMoves);
      assertEqual(altRun.invalidMoveIndex, null);
      assertEqual(altRun.board.moveCount, 9);
      assertEqual(isPuzzleSolved(altRun.board), true);
    },
  },
  {
    name: 'cyclic network traversal terminates cleanly without infinite loops',
    run: () => {
      const cyclicPuzzle: CircuitPuzzleDefinition = {
        puzzleId: 'cycle_test',
        puzzleVersion: 1,
        stageNumber: 1,
        title: 'Cycle Test',
        tagline: 'Test',
        difficulty: 'medium',
        rows: 2,
        cols: 3,
        sourcePos: { row: 0, col: 0 },
        bulbPos: { row: 1, col: 2 },
        tutorialTargetPos: { row: 0, col: 1 },
        tiles: [
          { row: 0, col: 0, kind: 'source', initialOrientation: 0, fixed: true },
          { row: 0, col: 1, kind: 'tee', initialOrientation: 1, fixed: false },
          { row: 0, col: 2, kind: 'elbow', initialOrientation: 2, fixed: false },
          { row: 1, col: 0, kind: 'elbow', initialOrientation: 0, fixed: false },
          { row: 1, col: 1, kind: 'tee', initialOrientation: 3, fixed: false },
          { row: 1, col: 2, kind: 'bulb', initialOrientation: 0, fixed: true },
        ],
        referenceSolutionMoves: [],
        scoring: {
          optimalMoves: 1,
          threeStarMaxMoves: 2,
          twoStarMaxMoves: 4,
          maxStars: 3,
        },
      };

      const board = createBoardFromPuzzle(cyclicPuzzle);
      const conn = computeConnectivity(board);
      assertEqual(conn.bulbReached, true);
      assertEqual(conn.energizedTileKeys.has(posKey(0, 1)), true);
      assertEqual(conn.energizedTileKeys.has(posKey(1, 1)), true);
      assertEqual(conn.energizedTileKeys.has(posKey(1, 2)), true);
    },
  },
  {
    name: 'scoring thresholds reward move efficiency without zero-star solve penalties',
    run: () => {
      const cfg = STAGE_ONE_CIRCUIT_PUZZLE.scoring;

      const optimal = scoreCircuitCompletion(8, 25000, cfg);
      assertEqual(optimal.earnedStars, 3);
      assertEqual(optimal.normalizedScore, 100);
      assertEqual(optimal.isOptimal, true);

      const threeStar = scoreCircuitCompletion(11, 45000, cfg);
      assertEqual(threeStar.earnedStars, 3);
      assertEqual(threeStar.normalizedScore, 94);
      assertEqual(threeStar.isOptimal, false);

      const twoStar = scoreCircuitCompletion(12, 30000, cfg);
      assertEqual(twoStar.earnedStars, 2);
      assertEqual(twoStar.normalizedScore, 65);

      const twoStarEdge = scoreCircuitCompletion(18, 90000, cfg);
      assertEqual(twoStarEdge.earnedStars, 2);

      const oneStar = scoreCircuitCompletion(19, 120000, cfg);
      assertEqual(oneStar.earnedStars, 1);
      assertEqual(oneStar.normalizedScore, 30);

      const manyMoves = scoreCircuitCompletion(60, 300000, cfg);
      assertEqual(manyMoves.earnedStars, 1);
      assertEqual(manyMoves.normalizedScore, 30);
    },
  },
]);
