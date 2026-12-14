import {
  EchoNodeId,
  EchoRoundResult,
  EchoStageScoreOutcome,
} from './engine/types';

export interface EchoRoundSubmission {
  round_index: number;
  recalled_nodes: readonly EchoNodeId[];
}

export interface EchoSubmissionPayload {
  challenge_id: string;
  config_version: number;
  elapsed_ms: number;
  rounds: readonly EchoRoundSubmission[];
}

export interface EchoCompletionResult {
  sessionId: string;
  challengeId: string;
  configVersion: number;
  elapsedMs: number;
  roundResults: readonly EchoRoundResult[];
  outcome: EchoStageScoreOutcome;
  completedAtIso: string;
}

export function toEchoSubmissionPayload(
  result: EchoCompletionResult
): EchoSubmissionPayload {
  return {
    challenge_id: result.challengeId,
    config_version: result.configVersion,
    elapsed_ms: Math.max(1000, Math.round(result.elapsedMs)),
    rounds: result.roundResults.map((r) => ({
      round_index: r.roundIndex,
      recalled_nodes: [...r.recalledNodes],
    })),
  };
}
