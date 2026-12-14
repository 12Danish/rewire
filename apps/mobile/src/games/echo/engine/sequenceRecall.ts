import { scoreEchoStage } from './scoring';
import {
  EchoChallengeSet,
  EchoGameState,
  EchoNodeId,
  EchoRoundPhase,
  EchoRoundResult,
  EchoSelectionResult,
} from './types';

export function createEchoGameState(
  challenge: EchoChallengeSet
): EchoGameState {
  return {
    challenge,
    roundIndex: 0,
    phase: 'initializing',
    phaseBeforePause: null,
    playbackToken: 1,
    observedCount: 0,
    recalledNodes: [],
    wrongNodeId: null,
    roundResults: [],
    stageOutcome: null,
  };
}

export function getCurrentExpectedSequence(
  state: EchoGameState
): readonly EchoNodeId[] {
  const idx = Math.min(
    Math.max(0, state.roundIndex),
    state.challenge.rounds.length - 1
  );
  return state.challenge.rounds[idx];
}

export function beginRoundPreparation(state: EchoGameState): EchoGameState {
  if (
    state.phase !== 'initializing' &&
    state.phase !== 'transitioning_next'
  ) {
    return state;
  }

  return {
    ...state,
    phase: 'preparing_round',
    playbackToken: state.playbackToken + 1,
    observedCount: 0,
    recalledNodes: [],
    wrongNodeId: null,
  };
}

export function startObservation(
  state: EchoGameState,
  expectedToken?: number
): EchoGameState {
  if (
    expectedToken !== undefined &&
    expectedToken !== state.playbackToken
  ) {
    return state;
  }
  if (state.phase !== 'preparing_round') {
    return state;
  }

  return {
    ...state,
    phase: 'observing',
    observedCount: 1,
  };
}

export function advanceObservationStep(
  state: EchoGameState,
  nextCount: number,
  expectedToken?: number
): EchoGameState {
  if (
    expectedToken !== undefined &&
    expectedToken !== state.playbackToken
  ) {
    return state;
  }
  if (state.phase !== 'observing') {
    return state;
  }

  const expected = getCurrentExpectedSequence(state);
  const clamped = Math.min(expected.length, Math.max(state.observedCount, nextCount));

  return {
    ...state,
    observedCount: clamped,
    phase: clamped >= expected.length ? 'holding_sequence' : 'observing',
  };
}

export function startDissolution(
  state: EchoGameState,
  expectedToken?: number
): EchoGameState {
  if (
    expectedToken !== undefined &&
    expectedToken !== state.playbackToken
  ) {
    return state;
  }
  if (state.phase !== 'holding_sequence') {
    return state;
  }

  return {
    ...state,
    phase: 'dissolving',
  };
}

export function finishDissolutionAndStartRecall(
  state: EchoGameState,
  expectedToken?: number
): EchoGameState {
  if (
    expectedToken !== undefined &&
    expectedToken !== state.playbackToken
  ) {
    return state;
  }
  if (state.phase !== 'dissolving') {
    return state;
  }

  return {
    ...state,
    phase: 'recalling',
    observedCount: 0,
    recalledNodes: [],
    wrongNodeId: null,
  };
}

/**
 * Authoritatively validates a committed node selection during recall.
 * Strictly ignores input outside `phase === 'recalling'` and ignores
 * already-accepted nodes in the current round.
 */
export function applyRecallNodeSelection(
  state: EchoGameState,
  nodeId: EchoNodeId
): EchoSelectionResult {
  const expected = getCurrentExpectedSequence(state);

  if (state.phase !== 'recalling') {
    return {
      state,
      accepted: false,
      outcome: 'ignored',
      nodeId,
      recalledCount: state.recalledNodes.length,
      expectedCount: expected.length,
    };
  }

  // Never double-count or penalize touching an already-accepted node in this round
  if (state.recalledNodes.includes(nodeId)) {
    return {
      state,
      accepted: false,
      outcome: 'ignored',
      nodeId,
      recalledCount: state.recalledNodes.length,
      expectedCount: expected.length,
    };
  }

  const nextIndex = state.recalledNodes.length;
  const expectedNode = expected[nextIndex];

  if (nodeId === expectedNode) {
    const nextRecalled = [...state.recalledNodes, nodeId];
    const completedRound = nextRecalled.length >= expected.length;

    if (!completedRound) {
      return {
        state: {
          ...state,
          recalledNodes: nextRecalled,
        },
        accepted: true,
        outcome: 'node_correct',
        nodeId,
        recalledCount: nextRecalled.length,
        expectedCount: expected.length,
      };
    }

    const roundResult: EchoRoundResult = {
      roundIndex: state.roundIndex,
      expectedNodes: expected,
      recalledNodes: nextRecalled,
      status: 'restored',
      correctNodeCount: expected.length,
      expectedNodeCount: expected.length,
    };

    return {
      state: {
        ...state,
        phase: 'round_success',
        playbackToken: state.playbackToken + 1,
        recalledNodes: nextRecalled,
        roundResults: [...state.roundResults, roundResult],
      },
      accepted: true,
      outcome: 'round_restored',
      nodeId,
      recalledCount: nextRecalled.length,
      expectedCount: expected.length,
    };
  }

  // Committed an incorrect node -> end current round gracefully
  const recordedNodes = [...state.recalledNodes, nodeId];
  const roundResult: EchoRoundResult = {
    roundIndex: state.roundIndex,
    expectedNodes: expected,
    recalledNodes: recordedNodes,
    status: 'missed',
    correctNodeCount: state.recalledNodes.length,
    expectedNodeCount: expected.length,
  };

  return {
    state: {
      ...state,
      phase: 'round_failure',
      playbackToken: state.playbackToken + 1,
      wrongNodeId: nodeId,
      roundResults: [...state.roundResults, roundResult],
    },
    accepted: true,
    outcome: 'round_missed',
    nodeId,
    recalledCount: state.recalledNodes.length,
    expectedCount: expected.length,
  };
}

export function advanceAfterRoundFeedback(
  state: EchoGameState,
  expectedToken?: number
): EchoGameState {
  if (
    expectedToken !== undefined &&
    expectedToken !== state.playbackToken
  ) {
    return state;
  }
  if (state.phase !== 'round_success' && state.phase !== 'round_failure') {
    return state;
  }

  const nextRoundIdx = state.roundIndex + 1;
  if (nextRoundIdx < state.challenge.rounds.length) {
    return {
      ...state,
      roundIndex: nextRoundIdx,
      phase: 'transitioning_next',
      playbackToken: state.playbackToken + 1,
      observedCount: 0,
      recalledNodes: [],
      wrongNodeId: null,
    };
  }

  const outcome = scoreEchoStage(state.roundResults);
  return {
    ...state,
    phase: 'completing_stage',
    playbackToken: state.playbackToken + 1,
    stageOutcome: outcome,
  };
}

export function finalizeEchoStage(state: EchoGameState): EchoGameState {
  if (state.phase !== 'completing_stage' || !state.stageOutcome) {
    return state;
  }

  return {
    ...state,
    phase: state.stageOutcome.passed ? 'stage_completed' : 'stage_unsuccessful',
  };
}

const PAUSABLE_PHASES: ReadonlySet<EchoRoundPhase> = new Set([
  'preparing_round',
  'observing',
  'holding_sequence',
  'dissolving',
  'recalling',
]);

export function pauseEchoGame(state: EchoGameState): EchoGameState {
  if (state.phase === 'paused' || !PAUSABLE_PHASES.has(state.phase)) {
    return state;
  }

  return {
    ...state,
    phaseBeforePause: state.phase,
    phase: 'paused',
    playbackToken: state.playbackToken + 1,
  };
}

/**
 * Interruption recovery policy:
 * - Interrupted during observation/hold/dissolve -> replay the same sequence cleanly from preparing_round.
 * - Interrupted during recall -> resume recall with all previously accepted nodes intact.
 */
export function resumeEchoGame(state: EchoGameState): EchoGameState {
  if (state.phase !== 'paused' || !state.phaseBeforePause) {
    return state;
  }

  if (state.phaseBeforePause === 'recalling') {
    return {
      ...state,
      phase: 'recalling',
      phaseBeforePause: null,
      playbackToken: state.playbackToken + 1,
    };
  }

  return {
    ...state,
    phase: 'preparing_round',
    phaseBeforePause: null,
    playbackToken: state.playbackToken + 1,
    observedCount: 0,
    recalledNodes: [],
    wrongNodeId: null,
  };
}

export function abandonEchoGame(state: EchoGameState): EchoGameState {
  if (
    state.phase === 'stage_completed' ||
    state.phase === 'stage_unsuccessful' ||
    state.phase === 'abandoned'
  ) {
    return state;
  }

  return {
    ...state,
    phase: 'abandoned',
    phaseBeforePause: null,
    playbackToken: state.playbackToken + 1,
  };
}
