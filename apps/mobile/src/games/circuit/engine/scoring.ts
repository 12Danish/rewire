import { CircuitScoreOutcome, CircuitScoringConfig } from './types';

/**
 * Move-efficiency Circuit scoring (no countdown penalty; every valid solve earns >= 1 star).
 * Maps cleanly onto Rewire's canonical star thresholds:
 * - 3 stars: normalizedScore >= 75 (95..100)
 * - 2 stars: normalizedScore in 31..74 (65)
 * - 1 star:  normalizedScore in 1..30 (30)
 */
export function scoreCircuitCompletion(
  moveCount: number,
  elapsedMs: number,
  config: CircuitScoringConfig
): CircuitScoreOutcome {
  const safeMoves = Math.max(1, Math.round(moveCount));
  const safeElapsed = Math.max(0, Math.round(elapsedMs));

  if (safeMoves <= config.threeStarMaxMoves) {
    const extraMoves = Math.max(0, safeMoves - config.optimalMoves);
    const normalizedScore = Math.max(90, 100 - extraMoves * 2);
    return {
      earnedStars: 3,
      maxStars: config.maxStars,
      normalizedScore,
      moveCount: safeMoves,
      elapsedMs: safeElapsed,
      isOptimal: safeMoves <= config.optimalMoves,
      tierLabel: safeMoves <= config.optimalMoves ? 'Optimal' : 'Efficient',
    };
  }

  if (safeMoves <= config.twoStarMaxMoves) {
    return {
      earnedStars: 2,
      maxStars: config.maxStars,
      normalizedScore: 65,
      moveCount: safeMoves,
      elapsedMs: safeElapsed,
      isOptimal: false,
      tierLabel: 'Efficient',
    };
  }

  return {
    earnedStars: 1,
    maxStars: config.maxStars,
    normalizedScore: 30,
    moveCount: safeMoves,
    elapsedMs: safeElapsed,
    isOptimal: false,
    tierLabel: 'Solved',
  };
}
