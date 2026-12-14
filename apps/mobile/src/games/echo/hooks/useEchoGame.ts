import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useGameSession } from '@/games/core';
import { gameAudio } from '@/games/shared/feedback/gameAudio';
import { gameHaptics } from '@/games/shared/feedback/gameHaptics';
import { useOnboardingStore } from '@/store/onboardingStore';

import { selectEchoChallenge } from '../config/challengePool';
import { CONSTELLATION_NODE_MAP } from '../config/constellationLayouts';
import { ECHO_CONFIG, ECHO_ROUNDS_CONFIG } from '../config/echoConfig';
import {
  abandonEchoGame,
  advanceAfterRoundFeedback,
  advanceObservationStep,
  applyRecallNodeSelection,
  beginRoundPreparation,
  createEchoGameState,
  finalizeEchoStage,
  finishDissolutionAndStartRecall,
  getCurrentExpectedSequence,
  pauseEchoGame,
  resumeEchoGame,
  startDissolution,
  startObservation,
} from '../engine/sequenceRecall';
import { EchoGameState, EchoNodeId } from '../engine/types';
import {
  ActiveTravelSegment,
  getSegmentBowSign,
} from '../components/EchoConnection';
import { EchoCompletionResult } from '../types';

interface UseEchoGameOptions {
  challengeIndex?: number;
  onComplete?: (result: EchoCompletionResult) => void | Promise<void>;
}

interface TravelMeta {
  fromId: EchoNodeId;
  toId: EchoNodeId;
  bowSign: 1 | -1;
}

/**
 * Coordinates the pure Echo 3-round state machine, monotonic active session
 * timer, playbackToken-guarded observation & dissolution animations, pentatonic
 * polyphonic audio, haptics, and AppState/modal pause recovery.
 */
export function useEchoGame({
  challengeIndex = 0,
  onComplete,
}: UseEchoGameOptions) {
  const reducedMotion = Boolean(useReducedMotion());
  const echoTutorialDone = useOnboardingStore((s) => s.echoTutorialDone);
  const markEchoTutorialDone = useOnboardingStore((s) => s.markEchoTutorialDone);

  const challenge = useMemo(
    () => selectEchoChallenge(challengeIndex),
    [challengeIndex]
  );

  const sessionCtrl = useGameSession({
    stageNumber: 2,
    gameType: 'echo',
    puzzleId: challenge.challengeId,
    puzzleVersion: challenge.configVersion,
    showTutorial: !echoTutorialDone,
  });

  const [gameState, setGameState] = useState<EchoGameState>(() =>
    createEchoGameState(challenge)
  );
  const [travelMeta, setTravelMeta] = useState<TravelMeta | null>(null);

  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const sessionCtrlRef = useRef(sessionCtrl);
  sessionCtrlRef.current = sessionCtrl;

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const modalPausedRef = useRef(false);
  const appPausedRef = useRef(false);

  const segmentProgress = useSharedValue(0);
  const dissolveProgress = useSharedValue(0);

  const clearScheduledTimers = useCallback(() => {
    for (const timer of timersRef.current) {
      clearTimeout(timer);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, delayMs: number) => {
    const id = setTimeout(fn, delayMs);
    timersRef.current.push(id);
    return id;
  }, []);

  const playNodePitch = useCallback((nodeId: EchoNodeId) => {
    const spec = CONSTELLATION_NODE_MAP[nodeId];
    const rate =
      ECHO_CONFIG.enableMusicalPitchShift && spec ? spec.playbackRate : 1.0;
    gameAudio.playEchoNode(rate);
  }, []);

  const syncPauseState = useCallback(() => {
    const shouldPause = modalPausedRef.current || appPausedRef.current;
    if (shouldPause) {
      clearScheduledTimers();
      cancelAnimation(segmentProgress);
      cancelAnimation(dissolveProgress);
      setTravelMeta(null);
      gameAudio.stopEvent('echo_dissolve', 120);
      sessionCtrlRef.current.pause();
      setGameState((prev) => {
        const next = pauseEchoGame(prev);
        stateRef.current = next;
        return next;
      });
    } else {
      sessionCtrlRef.current.resume();
      setGameState((prev) => {
        const next = resumeEchoGame(prev);
        stateRef.current = next;
        return next;
      });
    }
  }, [clearScheduledTimers, segmentProgress, dissolveProgress]);

  // AppState background/inactive interruption handler
  useEffect(() => {
    const handleAppState = (nextAppState: AppStateStatus) => {
      const nextPaused = nextAppState !== 'active';
      if (nextPaused === appPausedRef.current) return;
      appPausedRef.current = nextPaused;
      syncPauseState();
    };

    const sub = AppState.addEventListener('change', handleAppState);
    return () => {
      sub.remove();
    };
  }, [syncPauseState]);

  const setModalPaused = useCallback(
    (paused: boolean) => {
      if (modalPausedRef.current === paused) return;
      modalPausedRef.current = paused;
      syncPauseState();
    },
    [syncPauseState]
  );

  // Preload Echo sounds & kick off Round 1 on mount
  useEffect(() => {
    void gameAudio.preloadEchoSounds();
    setGameState((prev) => {
      if (prev.phase !== 'initializing') return prev;
      const next = beginRoundPreparation(prev);
      stateRef.current = next;
      return next;
    });

    return () => {
      clearScheduledTimers();
      cancelAnimation(segmentProgress);
      cancelAnimation(dissolveProgress);
      gameAudio.stopEvent('echo_dissolve', 100);
      gameAudio.stopEvent('echo_complete', 100);
      sessionCtrl.abandon();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Phase-driven observation, hold, dissolution, round feedback, and completion choreography
  useEffect(() => {
    clearScheduledTimers();
    const { phase, playbackToken, roundIndex, observedCount } = gameState;
    const expected = getCurrentExpectedSequence(gameState);
    const roundCfg =
      ECHO_ROUNDS_CONFIG[Math.min(roundIndex, ECHO_ROUNDS_CONFIG.length - 1)];

    if (phase === 'preparing_round') {
      setTravelMeta(null);
      segmentProgress.value = 0;
      dissolveProgress.value = 0;

      const primeDelay = reducedMotion
        ? Math.min(220, ECHO_CONFIG.initialPrimeDelayMs)
        : ECHO_CONFIG.initialPrimeDelayMs;

      schedule(() => {
        if (stateRef.current.playbackToken !== playbackToken) return;
        const firstNode = expected[0];
        if (firstNode) {
          playNodePitch(firstNode);
        }
        setGameState((prev) => {
          const next = startObservation(prev, playbackToken);
          stateRef.current = next;
          return next;
        });
      }, primeDelay);

      return;
    }

    if (phase === 'observing') {
      const edgeIdx = observedCount - 1;
      const fromId = expected[edgeIdx];
      const toId = expected[edgeIdx + 1];

      if (!fromId || !toId) {
        setTravelMeta(null);
        setGameState((prev) => {
          const next = advanceObservationStep(prev, expected.length, playbackToken);
          stateRef.current = next;
          return next;
        });
        return;
      }

      const travelDuration = Math.max(180, roundCfg.stepIntervalMs - 70);
      setTravelMeta({
        fromId,
        toId,
        bowSign: getSegmentBowSign(edgeIdx),
      });
      segmentProgress.value = 0;
      if (reducedMotion) {
        segmentProgress.value = 1;
      } else {
        segmentProgress.value = withTiming(1, {
          duration: travelDuration,
          easing: Easing.inOut(Easing.cubic),
        });
      }

      schedule(() => {
        if (stateRef.current.playbackToken !== playbackToken) return;
        playNodePitch(toId);
        if (edgeIdx >= expected.length - 2) {
          setTravelMeta(null);
        }
        setGameState((prev) => {
          const next = advanceObservationStep(
            prev,
            observedCount + 1,
            playbackToken
          );
          stateRef.current = next;
          return next;
        });
      }, roundCfg.stepIntervalMs);

      return;
    }

    if (phase === 'holding_sequence') {
      setTravelMeta(null);
      const holdMs = roundCfg.holdDurationMs;
      const audioLeadAt = Math.max(0, holdMs - ECHO_CONFIG.dissolveAudioLeadMs);

      schedule(() => {
        if (stateRef.current.playbackToken !== playbackToken) return;
        gameAudio.play('echo_dissolve');
      }, audioLeadAt);

      schedule(() => {
        if (stateRef.current.playbackToken !== playbackToken) return;
        setGameState((prev) => {
          const next = startDissolution(prev, playbackToken);
          stateRef.current = next;
          return next;
        });
      }, holdMs);

      return;
    }

    if (phase === 'dissolving') {
      setTravelMeta(null);
      const dissolveMs = reducedMotion ? 450 : roundCfg.dissolveDurationMs;
      dissolveProgress.value = 0;
      dissolveProgress.value = withTiming(1, {
        duration: dissolveMs,
        easing: Easing.out(Easing.quad),
      });

      schedule(() => {
        if (stateRef.current.playbackToken !== playbackToken) return;
        gameAudio.stopEvent('echo_dissolve', ECHO_CONFIG.dissolveAudioFadeOutMs);
        setGameState((prev) => {
          const next = finishDissolutionAndStartRecall(prev, playbackToken);
          stateRef.current = next;
          return next;
        });
      }, dissolveMs);

      return;
    }

    if (phase === 'round_success') {
      setTravelMeta(null);
      const isFinalRound = roundIndex >= challenge.rounds.length - 1;
      const holdMs = isFinalRound
        ? ECHO_CONFIG.finalRoundSuccessHoldMs
        : ECHO_CONFIG.roundSuccessHoldMs;

      schedule(() => {
        if (stateRef.current.playbackToken !== playbackToken) return;
        gameAudio.stopEvent('echo_complete', 180);
        setGameState((prev) => {
          const next = advanceAfterRoundFeedback(prev, playbackToken);
          stateRef.current = next;
          return next;
        });
      }, holdMs);

      return;
    }

    if (phase === 'round_failure') {
      setTravelMeta(null);
      schedule(() => {
        if (stateRef.current.playbackToken !== playbackToken) return;
        setGameState((prev) => {
          const next = advanceAfterRoundFeedback(prev, playbackToken);
          stateRef.current = next;
          return next;
        });
      }, ECHO_CONFIG.roundFailureHoldMs);

      return;
    }

    if (phase === 'transitioning_next') {
      setTravelMeta(null);
      schedule(() => {
        if (stateRef.current.playbackToken !== playbackToken) return;
        setGameState((prev) => {
          const next = beginRoundPreparation(prev);
          stateRef.current = next;
          return next;
        });
      }, ECHO_CONFIG.interRoundClearPauseMs);

      return;
    }

    if (phase === 'completing_stage') {
      setTravelMeta(null);
      const outcome = gameState.stageOutcome;
      const completionGuard = sessionCtrlRef.current.beginCompletion();
      if (!completionGuard.accepted || !outcome) return;

      sessionCtrlRef.current.finalizeCompletion();
      setGameState((prev) => {
        const next = finalizeEchoStage(prev);
        stateRef.current = next;
        return next;
      });

      const payload: EchoCompletionResult = {
        sessionId: completionGuard.session.sessionId,
        challengeId: challenge.challengeId,
        configVersion: challenge.configVersion,
        elapsedMs: completionGuard.elapsedMs,
        roundResults: gameState.roundResults,
        outcome,
        completedAtIso:
          completionGuard.session.completedAtIso ?? new Date().toISOString(),
      };
      void onCompleteRef.current?.(payload);
    }
  }, [
    gameState.phase,
    gameState.observedCount,
    gameState.playbackToken,
    gameState.roundIndex,
    challenge,
    reducedMotion,
    clearScheduledTimers,
    schedule,
    playNodePitch,
    segmentProgress,
    dissolveProgress,
  ]);

  const handleSelectNode = useCallback(
    (nodeId: EchoNodeId) => {
      const current = stateRef.current;
      const res = applyRecallNodeSelection(current, nodeId);
      if (!res.accepted) return;

      stateRef.current = res.state;
      setGameState(res.state);

      if (res.outcome === 'node_correct') {
        playNodePitch(nodeId);
        if (res.recalledCount === 1) {
          gameHaptics.trigger('selection', reducedMotion);
          if (!echoTutorialDone) {
            void markEchoTutorialDone();
            sessionCtrlRef.current.dismissTutorial();
          }
        } else {
          gameHaptics.trigger('light_impact', reducedMotion);
        }
        return;
      }

      if (res.outcome === 'round_restored') {
        playNodePitch(nodeId);
        gameHaptics.trigger('success', reducedMotion);
        if (!echoTutorialDone) {
          void markEchoTutorialDone();
          sessionCtrlRef.current.dismissTutorial();
        }
        // Let the final melody note land crisply before the warm chord swells
        schedule(() => {
          gameAudio.play('echo_complete');
        }, 120);
        return;
      }

      if (res.outcome === 'round_missed') {
        gameAudio.play('echo_error');
        gameHaptics.trigger('error', reducedMotion);
      }
    },
    [
      playNodePitch,
      reducedMotion,
      echoTutorialDone,
      markEchoTutorialDone,
      schedule,
    ]
  );

  const abandon = useCallback(() => {
    clearScheduledTimers();
    cancelAnimation(segmentProgress);
    cancelAnimation(dissolveProgress);
    setTravelMeta(null);
    gameAudio.stopEvent('echo_dissolve', 100);
    gameAudio.stopEvent('echo_complete', 100);
    sessionCtrlRef.current.abandon();
    setGameState((prev) => {
      const next = abandonEchoGame(prev);
      stateRef.current = next;
      return next;
    });
  }, [clearScheduledTimers, segmentProgress, dissolveProgress]);

  const activeTravel: ActiveTravelSegment | null = useMemo(() => {
    if (!travelMeta) return null;
    return {
      ...travelMeta,
      progress: segmentProgress,
    };
  }, [travelMeta, segmentProgress]);

  const expectedSequence = getCurrentExpectedSequence(gameState);

  // Derived visual node sets for EchoBoard
  const activeNodeIds = useMemo<ReadonlySet<EchoNodeId>>(() => {
    if (
      gameState.phase === 'observing' ||
      gameState.phase === 'holding_sequence'
    ) {
      return new Set(expectedSequence.slice(0, gameState.observedCount));
    }
    return new Set();
  }, [gameState.phase, gameState.observedCount, expectedSequence]);

  const recalledNodeIds = useMemo<ReadonlySet<EchoNodeId>>(() => {
    if (
      gameState.phase === 'recalling' ||
      gameState.phase === 'round_success' ||
      gameState.phase === 'round_failure'
    ) {
      return new Set(gameState.recalledNodes);
    }
    return new Set();
  }, [gameState.phase, gameState.recalledNodes]);

  const connectedNodes = useMemo<readonly EchoNodeId[]>(() => {
    if (
      gameState.phase === 'observing' ||
      gameState.phase === 'holding_sequence'
    ) {
      return expectedSequence.slice(0, gameState.observedCount);
    }
    if (
      gameState.phase === 'recalling' ||
      gameState.phase === 'round_success' ||
      gameState.phase === 'round_failure'
    ) {
      return gameState.recalledNodes;
    }
    return [];
  }, [
    gameState.phase,
    gameState.observedCount,
    gameState.recalledNodes,
    expectedSequence,
  ]);

  const errorEdge = useMemo(() => {
    if (
      gameState.phase !== 'round_failure' ||
      !gameState.wrongNodeId ||
      gameState.recalledNodes.length === 0
    ) {
      return null;
    }
    return {
      fromId: gameState.recalledNodes[gameState.recalledNodes.length - 1],
      toId: gameState.wrongNodeId,
    };
  }, [gameState.phase, gameState.wrongNodeId, gameState.recalledNodes]);

  const lastRecalledNodeId =
    gameState.phase === 'recalling' && gameState.recalledNodes.length > 0
      ? gameState.recalledNodes[gameState.recalledNodes.length - 1]
      : null;

  return {
    gameState,
    expectedSequence,
    activeNodeIds,
    recalledNodeIds,
    connectedNodes,
    lastRecalledNodeId,
    activeTravel,
    errorEdge,
    dissolveProgress,
    showTutorialHint:
      !echoTutorialDone &&
      gameState.roundIndex === 0 &&
      gameState.phase === 'recalling' &&
      gameState.recalledNodes.length === 0,
    handleSelectNode,
    setModalPaused,
    abandon,
  };
}
