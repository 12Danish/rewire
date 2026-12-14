import { CircuitMove, CircuitScoreOutcome } from './engine';

export interface CircuitCompletionResult {
  sessionId: string;
  puzzleId: string;
  puzzleVersion: number;
  moves: readonly CircuitMove[];
  moveCount: number;
  elapsedMs: number;
  outcome: CircuitScoreOutcome;
}

export interface GuestCircuitResult {
  schemaVersion: 2;
  attemptId: string;
  gameType: 'circuit';
  puzzleId: string;
  puzzleVersion: number;
  moves: readonly CircuitMove[];
  moveCount: number;
  elapsedMs: number;
  earnedStars: 0 | 1 | 2 | 3;
  normalizedScore: number;
  provisionalXp: number;
  skipped?: boolean;
  completedAt: string;
}

/**
 * Computes provisional local XP matching backend Stage 1 scale (base 120 XP)
 * prior to authoritative server confirmation.
 */
export function estimateStage1ProvisionalXp(normalizedScore: number): number {
  if (normalizedScore <= 0) return 0;
  return Math.max(40, Math.round(120 * (0.4 + 0.6 * (normalizedScore / 100))));
}

export function serializeGuestCircuitResult(
  result: CircuitCompletionResult
): string {
  const payload: GuestCircuitResult = {
    schemaVersion: 2,
    attemptId: result.sessionId,
    gameType: 'circuit',
    puzzleId: result.puzzleId,
    puzzleVersion: result.puzzleVersion,
    moves: result.moves,
    moveCount: result.moveCount,
    elapsedMs: result.elapsedMs,
    earnedStars: result.outcome.earnedStars,
    normalizedScore: result.outcome.normalizedScore,
    provisionalXp: estimateStage1ProvisionalXp(result.outcome.normalizedScore),
    completedAt: new Date().toISOString(),
  };
  return JSON.stringify(payload);
}

export function serializeGuestCircuitSkipped(attemptId: string): string {
  const payload: GuestCircuitResult = {
    schemaVersion: 2,
    attemptId,
    gameType: 'circuit',
    puzzleId: 'circuit_001',
    puzzleVersion: 1,
    moves: [],
    moveCount: 0,
    elapsedMs: 0,
    earnedStars: 0,
    normalizedScore: 0,
    provisionalXp: 0,
    skipped: true,
    completedAt: new Date().toISOString(),
  };
  return JSON.stringify(payload);
}

export function parseGuestCircuitResult(
  raw: string | null
): GuestCircuitResult | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GuestCircuitResult>;
    if (
      parsed.schemaVersion === 2 &&
      parsed.gameType === 'circuit' &&
      typeof parsed.attemptId === 'string' &&
      typeof parsed.puzzleId === 'string' &&
      Array.isArray(parsed.moves) &&
      typeof parsed.moveCount === 'number' &&
      typeof parsed.elapsedMs === 'number' &&
      typeof parsed.normalizedScore === 'number'
    ) {
      return parsed as GuestCircuitResult;
    }
    return null;
  } catch {
    return null;
  }
}
