import {
  assertDeepEqual,
  assertEqual,
  runSuite,
} from '../../../core/__tests__/testRunner';
import { selectEchoChallenge } from '../../config/challengePool';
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
} from '../sequenceRecall';
import { EchoGameState } from '../types';

function runRoundToRecall(initial: EchoGameState): EchoGameState {
  let state = beginRoundPreparation(initial);
  const tok = state.playbackToken;
  state = startObservation(state, tok);
  const expected = getCurrentExpectedSequence(state);
  for (let i = 2; i <= expected.length; i += 1) {
    state = advanceObservationStep(state, i, tok);
  }
  assertEqual(state.phase, 'holding_sequence');
  state = startDissolution(state, tok);
  assertEqual(state.phase, 'dissolving');
  state = finishDissolutionAndStartRecall(state, tok);
  assertEqual(state.phase, 'recalling');
  return state;
}

runSuite('EchoLifecycle', [
  {
    name: 'blocks all node selections during observation, hold, dissolution, and post-round states',
    run: () => {
      const challenge = selectEchoChallenge(0);
      let state = createEchoGameState(challenge);
      state = beginRoundPreparation(state);
      const tok = state.playbackToken;
      state = startObservation(state, tok);

      // Cannot select during observation
      const duringObs = applyRecallNodeSelection(state, 'n0');
      assertEqual(duringObs.accepted, false);
      assertEqual(duringObs.outcome, 'ignored');

      state = advanceObservationStep(state, 2, tok);
      state = advanceObservationStep(state, 3, tok);
      const duringHold = applyRecallNodeSelection(state, 'n0');
      assertEqual(duringHold.accepted, false);

      state = startDissolution(state, tok);
      const duringDissolve = applyRecallNodeSelection(state, 'n0');
      assertEqual(duringDissolve.accepted, false);
    },
  },
  {
    name: 'completes 3 rounds with mixed outcomes (2/3 restored) and produces accurate stage outcome',
    run: () => {
      const challenge = selectEchoChallenge(0);
      let state = createEchoGameState(challenge);

      // Round 1 (3 nodes): perfect restore
      state = runRoundToRecall(state);
      const r1 = challenge.rounds[0];
      let sel = applyRecallNodeSelection(state, r1[0]);
      assertEqual(sel.outcome, 'node_correct');
      state = sel.state;

      // Duplicate tap on already-accepted node is safely ignored
      const dup = applyRecallNodeSelection(state, r1[0]);
      assertEqual(dup.accepted, false);
      assertEqual(dup.outcome, 'ignored');

      sel = applyRecallNodeSelection(state, r1[1]);
      assertEqual(sel.outcome, 'node_correct');
      state = sel.state;

      sel = applyRecallNodeSelection(state, r1[2]);
      assertEqual(sel.outcome, 'round_restored');
      state = sel.state;
      assertEqual(state.phase, 'round_success');

      // Cannot submit extra nodes after round completes
      const extra = applyRecallNodeSelection(state, 'n8');
      assertEqual(extra.accepted, false);

      state = advanceAfterRoundFeedback(state, state.playbackToken);
      assertEqual(state.phase, 'transitioning_next');
      assertEqual(state.roundIndex, 1);

      // Round 2 (5 nodes): perfect restore
      state = runRoundToRecall(state);
      for (const nodeId of challenge.rounds[1]) {
        state = applyRecallNodeSelection(state, nodeId).state;
      }
      assertEqual(state.phase, 'round_success');
      state = advanceAfterRoundFeedback(state, state.playbackToken);
      assertEqual(state.roundIndex, 2);

      // Round 3 (7 nodes): correct first 2, wrong 3rd -> graceful round_failure
      state = runRoundToRecall(state);
      const r3 = challenge.rounds[2];
      state = applyRecallNodeSelection(state, r3[0]).state;
      state = applyRecallNodeSelection(state, r3[1]).state;
      // Pick any node that is not r3[0], r3[1], or r3[2]
      const wrongNode = r3[4];
      const failSel = applyRecallNodeSelection(state, wrongNode);
      assertEqual(failSel.accepted, true);
      assertEqual(failSel.outcome, 'round_missed');
      state = failSel.state;
      assertEqual(state.phase, 'round_failure');
      assertEqual(state.wrongNodeId, wrongNode);

      // Final transition computes stage outcome
      state = advanceAfterRoundFeedback(state, state.playbackToken);
      assertEqual(state.phase, 'completing_stage');
      assertEqual(state.stageOutcome?.successfulRounds, 2);
      assertEqual(state.stageOutcome?.earnedStars, 2);
      assertEqual(state.stageOutcome?.normalizedScore, 67);
      assertEqual(state.stageOutcome?.longestSequence, 5);
      assertEqual(state.stageOutcome?.totalCorrectNodes, 10);
      assertEqual(state.stageOutcome?.totalExpectedNodes, 15);
      assertEqual(state.stageOutcome?.recallAccuracyPct, 67);

      state = finalizeEchoStage(state);
      assertEqual(state.phase, 'stage_completed');
    },
  },
  {
    name: '0/3 restored rounds transitions to stage_unsuccessful with 0 stars',
    run: () => {
      const challenge = selectEchoChallenge(0);
      let state = createEchoGameState(challenge);

      for (let r = 0; r < 3; r += 1) {
        state = runRoundToRecall(state);
        const expected = challenge.rounds[r];
        const wrong = expected[expected.length - 1];
        state = applyRecallNodeSelection(state, wrong).state;
        assertEqual(state.phase, 'round_failure');
        state = advanceAfterRoundFeedback(state, state.playbackToken);
      }

      assertEqual(state.phase, 'completing_stage');
      assertEqual(state.stageOutcome?.earnedStars, 0);
      assertEqual(state.stageOutcome?.normalizedScore, 0);
      assertEqual(state.stageOutcome?.passed, false);

      state = finalizeEchoStage(state);
      assertEqual(state.phase, 'stage_unsuccessful');
    },
  },
  {
    name: 'pause during observation replays same sequence on resume; pause during recall preserves progress; stale tokens ignored',
    run: () => {
      const challenge = selectEchoChallenge(0);
      let state = createEchoGameState(challenge);
      state = beginRoundPreparation(state);
      const staleToken = state.playbackToken;
      state = startObservation(state, staleToken);
      state = advanceObservationStep(state, 2, staleToken);

      // Pause mid-observation
      state = pauseEchoGame(state);
      assertEqual(state.phase, 'paused');
      assertEqual(state.phaseBeforePause, 'observing');

      // Stale playback callback from before pause must be ignored
      const afterStale = advanceObservationStep(state, 3, staleToken);
      assertEqual(afterStale.phase, 'paused');

      // Resume resets cleanly to preparing_round for the same round
      state = resumeEchoGame(state);
      assertEqual(state.phase, 'preparing_round');
      assertEqual(state.roundIndex, 0);
      assertEqual(state.observedCount, 0);

      // Advance into recall and accept 1 node, then pause & resume
      const tok2 = state.playbackToken;
      state = startObservation(state, tok2);
      state = advanceObservationStep(state, 2, tok2);
      state = advanceObservationStep(state, 3, tok2);
      state = startDissolution(state, tok2);
      state = finishDissolutionAndStartRecall(state, tok2);
      state = applyRecallNodeSelection(state, challenge.rounds[0][0]).state;
      assertDeepEqual(state.recalledNodes, [challenge.rounds[0][0]]);

      state = pauseEchoGame(state);
      assertEqual(state.phase, 'paused');
      state = resumeEchoGame(state);
      assertEqual(state.phase, 'recalling');
      assertDeepEqual(state.recalledNodes, [challenge.rounds[0][0]]);

      // Abandon cleanly locks terminal state
      state = abandonEchoGame(state);
      assertEqual(state.phase, 'abandoned');
    },
  },
]);
