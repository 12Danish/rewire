import { GameLifecycle, GameSessionState, GameType } from './types';

export interface CreateSessionInput {
  sessionId: string;
  stageNumber: number;
  gameType: GameType;
  puzzleId: string;
  puzzleVersion: number;
  showTutorial: boolean;
  nowMs: number;
}

const VALID_TRANSITIONS: Record<GameLifecycle, readonly GameLifecycle[]> = {
  initializing: ['tutorial', 'playing', 'abandoned'],
  tutorial: ['playing', 'completing', 'abandoned'],
  playing: ['completing', 'abandoned'],
  completing: ['completed', 'abandoned'],
  completed: [],
  abandoned: [],
};

export function canTransitionLifecycle(
  from: GameLifecycle,
  to: GameLifecycle
): boolean {
  return VALID_TRANSITIONS[from].includes(to);
}

export function createGameSession(input: CreateSessionInput): GameSessionState {
  const initialPhase: GameLifecycle = input.showTutorial ? 'tutorial' : 'playing';
  return {
    sessionId: input.sessionId,
    stageNumber: input.stageNumber,
    gameType: input.gameType,
    puzzleId: input.puzzleId,
    puzzleVersion: input.puzzleVersion,
    lifecycle: initialPhase,
    accumulatedActiveMs: 0,
    activeSpanStartMs: input.nowMs,
    isPaused: false,
    completionCommitted: false,
    completedAtIso: null,
  };
}

export function getActiveElapsedMs(
  session: GameSessionState,
  nowMs: number
): number {
  if (session.activeSpanStartMs === null || session.isPaused) {
    return Math.max(0, Math.round(session.accumulatedActiveMs));
  }
  const delta = Math.max(0, nowMs - session.activeSpanStartMs);
  return Math.max(0, Math.round(session.accumulatedActiveMs + delta));
}

export function dismissSessionTutorial(
  session: GameSessionState
): GameSessionState {
  if (session.lifecycle !== 'tutorial') {
    return session;
  }
  return {
    ...session,
    lifecycle: 'playing',
  };
}

export function pauseGameSession(
  session: GameSessionState,
  nowMs: number
): GameSessionState {
  if (
    session.isPaused ||
    (session.lifecycle !== 'tutorial' && session.lifecycle !== 'playing')
  ) {
    return session;
  }
  return {
    ...session,
    accumulatedActiveMs: getActiveElapsedMs(session, nowMs),
    activeSpanStartMs: null,
    isPaused: true,
  };
}

export function resumeGameSession(
  session: GameSessionState,
  nowMs: number
): GameSessionState {
  if (
    !session.isPaused ||
    (session.lifecycle !== 'tutorial' && session.lifecycle !== 'playing')
  ) {
    return session;
  }
  return {
    ...session,
    activeSpanStartMs: nowMs,
    isPaused: false,
  };
}

/**
 * Transitions into `completing` (e.g., bulb ignition hold) and freezes active elapsed time.
 * Returns `{ session, accepted: false }` if already completing/completed/abandoned.
 */
export function beginSessionCompletion(
  session: GameSessionState,
  nowMs: number
): { session: GameSessionState; accepted: boolean; elapsedMs: number } {
  if (
    session.completionCommitted ||
    !canTransitionLifecycle(session.lifecycle, 'completing')
  ) {
    return {
      session,
      accepted: false,
      elapsedMs: getActiveElapsedMs(session, nowMs),
    };
  }

  const finalElapsed = getActiveElapsedMs(session, nowMs);
  return {
    session: {
      ...session,
      lifecycle: 'completing',
      accumulatedActiveMs: finalElapsed,
      activeSpanStartMs: null,
      isPaused: false,
      completionCommitted: true,
      completedAtIso: new Date().toISOString(),
    },
    accepted: true,
    elapsedMs: finalElapsed,
  };
}

export function finalizeSessionCompletion(
  session: GameSessionState
): GameSessionState {
  if (!canTransitionLifecycle(session.lifecycle, 'completed')) {
    return session;
  }
  return {
    ...session,
    lifecycle: 'completed',
  };
}

export function abandonGameSession(
  session: GameSessionState,
  nowMs: number
): GameSessionState {
  if (!canTransitionLifecycle(session.lifecycle, 'abandoned')) {
    return session;
  }
  return {
    ...session,
    lifecycle: 'abandoned',
    accumulatedActiveMs: getActiveElapsedMs(session, nowMs),
    activeSpanStartMs: null,
    isPaused: false,
  };
}

export function restartGameSession(
  session: GameSessionState,
  nextSessionId: string,
  nowMs: number,
  showTutorial = false
): GameSessionState {
  return createGameSession({
    sessionId: nextSessionId,
    stageNumber: session.stageNumber,
    gameType: session.gameType,
    puzzleId: session.puzzleId,
    puzzleVersion: session.puzzleVersion,
    showTutorial,
    nowMs,
  });
}

export function formatElapsedClock(elapsedMs: number): string {
  const totalSec = Math.max(0, Math.floor(elapsedMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}
