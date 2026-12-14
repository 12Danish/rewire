import { EchoRoundResult, EchoStageScoreOutcome } from './types';

/**
 * Deterministic scoring policy for Echo (Stage 2).
 *
 * Aligned with Rewire's canonical star thresholds (score_to_stars & getStars):
 * - 3/3 restored -> 3 stars -> normalizedScore = 100 (>= 75)
 * - 2/3 restored -> 2 stars -> normalizedScore = 67  (31..74)
 * - 1/3 restored -> 1 star  -> normalizedScore = 30  (1..30)
 * - 0/3 restored -> 0 stars -> normalizedScore = 0   (retry state, Stage 3 stays locked)
 */
export function scoreEchoStage(
  roundResults: readonly EchoRoundResult[]
): EchoStageScoreOutcome {
  const totalRounds = roundResults.length;
  let successfulRounds = 0;
  let totalCorrectNodes = 0;
  let totalExpectedNodes = 0;
  let longestSequence = 0;

  for (const round of roundResults) {
    totalCorrectNodes += round.correctNodeCount;
    totalExpectedNodes += round.expectedNodeCount;
    if (round.status === 'restored') {
      successfulRounds += 1;
      if (round.expectedNodeCount > longestSequence) {
        longestSequence = round.expectedNodeCount;
      }
    }
  }

  const earnedStars = Math.min(3, Math.max(0, successfulRounds)) as
    | 0
    | 1
    | 2
    | 3;

  const normalizedScore =
    earnedStars === 3
      ? 100
      : earnedStars === 2
        ? 67
        : earnedStars === 1
          ? 30
          : 0;

  const recallAccuracyPct =
    totalExpectedNodes > 0
      ? Math.round((totalCorrectNodes / totalExpectedNodes) * 100)
      : 0;

  return {
    successfulRounds,
    totalRounds,
    totalCorrectNodes,
    totalExpectedNodes,
    recallAccuracyPct,
    longestSequence,
    earnedStars,
    normalizedScore,
    passed: earnedStars > 0,
  };
}
