export type EchoNodeId =
  | 'n0'
  | 'n1'
  | 'n2'
  | 'n3'
  | 'n4'
  | 'n5'
  | 'n6'
  | 'n7'
  | 'n8';

export const ECHO_NODE_IDS: readonly EchoNodeId[] = [
  'n0',
  'n1',
  'n2',
  'n3',
  'n4',
  'n5',
  'n6',
  'n7',
  'n8',
] as const;

export interface EchoPoint {
  x: number;
  y: number;
}

export interface EchoNodeSpec {
  id: EchoNodeId;
  index: number;
  /** Normalized horizontal coordinate in [0..1] */
  nx: number;
  /** Normalized vertical coordinate in [0..1] */
  ny: number;
  /** Human-friendly musical note name for diagnostics/accessibility */
  noteName: string;
  /** Playback rate multiplier applied to echo_node.mp3 (clamped to [0.5, 2.0]) */
  playbackRate: number;
  /** Accessible label for screen readers */
  label: string;
}

export interface ProjectedEchoNode extends EchoNodeSpec {
  x: number;
  y: number;
}

export interface EchoRoundConfig {
  roundIndex: 0 | 1 | 2;
  sequenceLength: number;
  stepIntervalMs: number;
  holdDurationMs: number;
  dissolveDurationMs: number;
  difficultyLabel: 'Easy' | 'Medium' | 'Challenging';
}

export interface EchoChallengeSet {
  challengeId: string;
  configVersion: number;
  layoutId: string;
  rounds: readonly [
    readonly EchoNodeId[],
    readonly EchoNodeId[],
    readonly EchoNodeId[],
  ];
}

export type EchoRoundPhase =
  | 'initializing'
  | 'preparing_round'
  | 'observing'
  | 'holding_sequence'
  | 'dissolving'
  | 'recalling'
  | 'round_success'
  | 'round_failure'
  | 'transitioning_next'
  | 'completing_stage'
  | 'stage_completed'
  | 'stage_unsuccessful'
  | 'paused'
  | 'abandoned';

export type EchoRoundOutcomeStatus = 'pending' | 'restored' | 'missed';

export interface EchoRoundResult {
  roundIndex: number;
  expectedNodes: readonly EchoNodeId[];
  recalledNodes: readonly EchoNodeId[];
  status: 'restored' | 'missed';
  correctNodeCount: number;
  expectedNodeCount: number;
}

export interface EchoStageScoreOutcome {
  successfulRounds: number;
  totalRounds: number;
  totalCorrectNodes: number;
  totalExpectedNodes: number;
  recallAccuracyPct: number;
  longestSequence: number;
  earnedStars: 0 | 1 | 2 | 3;
  normalizedScore: number;
  passed: boolean;
}

export interface EchoGameState {
  challenge: EchoChallengeSet;
  roundIndex: number;
  phase: EchoRoundPhase;
  /** Phase to restore when resuming from pause */
  phaseBeforePause: Exclude<EchoRoundPhase, 'paused'> | null;
  /** Monotonic token incremented on every round start, pause, or reset to discard stale timers */
  playbackToken: number;
  /** Number of nodes currently illuminated during observation (0..expected.length) */
  observedCount: number;
  /** Accepted correct nodes recalled so far in the current round */
  recalledNodes: readonly EchoNodeId[];
  /** Wrong node committed on round failure (for vermilion shake feedback) */
  wrongNodeId: EchoNodeId | null;
  /** Completed round summaries */
  roundResults: readonly EchoRoundResult[];
  /** Derived final stage scoring outcome once all 3 rounds finish */
  stageOutcome: EchoStageScoreOutcome | null;
}

export interface EchoSelectionResult {
  state: EchoGameState;
  accepted: boolean;
  outcome: 'ignored' | 'node_correct' | 'round_restored' | 'round_missed';
  nodeId: EchoNodeId;
  recalledCount: number;
  expectedCount: number;
}

export interface EchoGeometryRadii {
  visualRadius: number;
  hitRadius: number;
  magneticRadius: number;
}

export interface MagneticSnapSample {
  /** Adjusted tip point for the elastic finger trail */
  tipX: number;
  tipY: number;
  /** Candidate node currently pulling the trail, or null */
  hoverNodeId: EchoNodeId | null;
  /** Proximity strength in [0..1] */
  pullStrength: number;
}
