import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

import { generateUuidV4 } from '@/lib/uuid';

import {
  abandonGameSession,
  beginSessionCompletion,
  createGameSession,
  dismissSessionTutorial,
  finalizeSessionCompletion,
  getActiveElapsedMs,
  pauseGameSession,
  restartGameSession,
  resumeGameSession,
} from './gameSession';
import { GameSessionState, GameType } from './types';

function monotonicNowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

interface UseGameSessionOptions {
  stageNumber: number;
  gameType: GameType;
  puzzleId: string;
  puzzleVersion: number;
  showTutorial: boolean;
}

/**
 * Shared React Native session manager for interactive cognitive games.
 * Tracks monotonic active elapsed time (pausing automatically on AppState backgrounding)
 * and guarantees single-fire completion per session.
 */
export function useGameSession(options: UseGameSessionOptions) {
  const [session, setSession] = useState<GameSessionState>(() =>
    createGameSession({
      sessionId: generateUuidV4(),
      stageNumber: options.stageNumber,
      gameType: options.gameType,
      puzzleId: options.puzzleId,
      puzzleVersion: options.puzzleVersion,
      showTutorial: options.showTutorial,
      nowMs: monotonicNowMs(),
    })
  );

  const sessionRef = useRef(session);
  sessionRef.current = session;

  // Pause active elapsed timer whenever the app is backgrounded or inactive
  useEffect(() => {
    const handleAppState = (nextState: AppStateStatus) => {
      const now = monotonicNowMs();
      if (nextState === 'active') {
        setSession((prev) => resumeGameSession(prev, now));
      } else {
        setSession((prev) => pauseGameSession(prev, now));
      }
    };

    const sub = AppState.addEventListener('change', handleAppState);
    return () => {
      sub.remove();
    };
  }, []);

  const getElapsedMs = useCallback(() => {
    return getActiveElapsedMs(sessionRef.current, monotonicNowMs());
  }, []);

  const dismissTutorial = useCallback(() => {
    setSession((prev) => dismissSessionTutorial(prev));
  }, []);

  const pause = useCallback(() => {
    setSession((prev) => pauseGameSession(prev, monotonicNowMs()));
  }, []);

  const resume = useCallback(() => {
    setSession((prev) => resumeGameSession(prev, monotonicNowMs()));
  }, []);

  const beginCompletion = useCallback(() => {
    const now = monotonicNowMs();
    const res = beginSessionCompletion(sessionRef.current, now);
    if (res.accepted) {
      sessionRef.current = res.session;
      setSession(res.session);
    }
    return res;
  }, []);

  const finalizeCompletion = useCallback(() => {
    setSession((prev) => finalizeSessionCompletion(prev));
  }, []);

  const abandon = useCallback(() => {
    setSession((prev) => abandonGameSession(prev, monotonicNowMs()));
  }, []);

  const restart = useCallback((showTutorial = false) => {
    const next = restartGameSession(
      sessionRef.current,
      generateUuidV4(),
      monotonicNowMs(),
      showTutorial
    );
    sessionRef.current = next;
    setSession(next);
    return next;
  }, []);

  return {
    session,
    getElapsedMs,
    dismissTutorial,
    pause,
    resume,
    beginCompletion,
    finalizeCompletion,
    abandon,
    restart,
  };
}
