import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import {
  CircuitBoardState,
  CircuitPuzzleDefinition,
  computeConnectivity,
  createBoardFromPuzzle,
  rotateBoardTile,
  scoreCircuitCompletion,
} from '@/games/circuit/engine';
import { useGameSession } from '@/games/core';
import { gameAudio } from '@/games/shared/feedback/gameAudio';
import { gameHaptics } from '@/games/shared/feedback/gameHaptics';

import { CircuitCompletionResult } from '../types';

interface UseCircuitGameOptions {
  puzzle: CircuitPuzzleDefinition;
  initialShowTutorial: boolean;
  onTutorialDismissed?: () => void;
  onSolved: (result: CircuitCompletionResult) => void;
}

const BULB_HOLD_MS = 1050;
const REDUCED_BULB_HOLD_MS = 350;

/**
 * Manages deterministic Circuit puzzle state, non-blocking tutorial dismissal,
 * tactile audio/haptics, and the 1000ms bulb-ignition choreography before firing onSolved once.
 */
export function useCircuitGame({
  puzzle,
  initialShowTutorial,
  onTutorialDismissed,
  onSolved,
}: UseCircuitGameOptions) {
  const reducedMotion = Boolean(useReducedMotion());
  const {
    session,
    getElapsedMs,
    dismissTutorial,
    beginCompletion,
    finalizeCompletion,
    restart: restartSession,
    abandon,
  } = useGameSession({
    stageNumber: puzzle.stageNumber,
    gameType: 'circuit',
    puzzleId: puzzle.puzzleId,
    puzzleVersion: puzzle.puzzleVersion,
    showTutorial: initialShowTutorial,
  });

  const [board, setBoard] = useState<CircuitBoardState>(() =>
    createBoardFromPuzzle(puzzle)
  );
  const [resetToken, setResetToken] = useState(0);

  const boardRef = useRef(board);
  boardRef.current = board;

  const prevEnergizedCountRef = useRef(
    computeConnectivity(board).energizedCount
  );
  const bulbHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const igniteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSolvedRef = useRef(onSolved);
  onSolvedRef.current = onSolved;
  const onTutorialDismissedRef = useRef(onTutorialDismissed);
  onTutorialDismissedRef.current = onTutorialDismissed;

  const connectivity = useMemo(() => computeConnectivity(board), [board]);

  useEffect(() => {
    void gameAudio.preloadCircuitSounds();
    return () => {
      if (igniteTimerRef.current) {
        clearTimeout(igniteTimerRef.current);
      }
      if (bulbHoldTimerRef.current) {
        clearTimeout(bulbHoldTimerRef.current);
      }
    };
  }, []);

  const handlePressTile = useCallback(
    (row: number, col: number, fixed: boolean) => {
      if (
        session.lifecycle === 'completing' ||
        session.lifecycle === 'completed'
      ) {
        return;
      }

      if (fixed) {
        gameHaptics.trigger('selection', reducedMotion);
        return;
      }

      const currentBoard = boardRef.current;
      const rotated = rotateBoardTile(currentBoard, row, col);
      if (!rotated.accepted) return;

      boardRef.current = rotated.board;
      setBoard(rotated.board);

      const nextConn = computeConnectivity(rotated.board);
      const prevCount = prevEnergizedCountRef.current;
      prevEnergizedCountRef.current = nextConn.energizedCount;

      if (session.lifecycle === 'tutorial') {
        dismissTutorial();
        onTutorialDismissedRef.current?.();
      }

      gameAudio.play('tile_rotated');
      gameHaptics.trigger('selection', reducedMotion);

      if (nextConn.bulbReached) {
        const comp = beginCompletion();
        if (!comp.accepted) return;

        // Bulb illumination feedback (400-1000ms showcase hold before transition)
        const ignitionDelay = reducedMotion ? 40 : 220;
        const holdDuration = reducedMotion ? REDUCED_BULB_HOLD_MS : BULB_HOLD_MS;

        igniteTimerRef.current = setTimeout(() => {
          gameAudio.play('circuit_completed');
          gameHaptics.trigger('success', reducedMotion);
        }, ignitionDelay);

        bulbHoldTimerRef.current = setTimeout(() => {
          if (igniteTimerRef.current) {
            clearTimeout(igniteTimerRef.current);
            igniteTimerRef.current = null;
          }
          finalizeCompletion();
          const outcome = scoreCircuitCompletion(
            rotated.board.moveCount,
            comp.elapsedMs,
            puzzle.scoring
          );
          onSolvedRef.current({
            sessionId: comp.session.sessionId,
            puzzleId: puzzle.puzzleId,
            puzzleVersion: puzzle.puzzleVersion,
            moves: rotated.board.moves,
            moveCount: rotated.board.moveCount,
            elapsedMs: comp.elapsedMs,
            outcome,
          });
        }, holdDuration);
        return;
      }

      if (nextConn.energizedCount > prevCount) {
        gameAudio.play('connection_created');
        gameHaptics.trigger('light_impact', reducedMotion);
      } else if (nextConn.energizedCount < prevCount) {
        gameAudio.play('connection_broken');
      }
    },
    [
      session.lifecycle,
      reducedMotion,
      dismissTutorial,
      beginCompletion,
      finalizeCompletion,
      puzzle.puzzleId,
      puzzle.puzzleVersion,
      puzzle.scoring,
    ]
  );

  const handleRestart = useCallback(() => {
    if (igniteTimerRef.current) {
      clearTimeout(igniteTimerRef.current);
      igniteTimerRef.current = null;
    }
    if (bulbHoldTimerRef.current) {
      clearTimeout(bulbHoldTimerRef.current);
      bulbHoldTimerRef.current = null;
    }
    const freshBoard = createBoardFromPuzzle(puzzle);
    boardRef.current = freshBoard;
    prevEnergizedCountRef.current = computeConnectivity(freshBoard).energizedCount;
    setBoard(freshBoard);
    setResetToken((n) => n + 1);
    restartSession(false);
    gameAudio.play('ui_tap');
    gameHaptics.trigger('light_impact', reducedMotion);
  }, [puzzle, restartSession, reducedMotion]);

  const isInteractive =
    session.lifecycle === 'tutorial' || session.lifecycle === 'playing';
  const timerActive = isInteractive && !session.isPaused;
  const showTutorial = session.lifecycle === 'tutorial';

  return {
    board,
    connectivity,
    session,
    getElapsedMs,
    timerActive,
    isInteractive,
    showTutorial,
    resetToken,
    handlePressTile,
    handleRestart,
    abandon,
  };
}
