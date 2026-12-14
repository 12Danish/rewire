import { EchoGeometryRadii, EchoRoundConfig } from '../engine/types';

export const ECHO_CONFIG_VERSION = 1 as const;
export const ECHO_LAYOUT_ID = 'constellation_v1' as const;

export const ECHO_ROUNDS_CONFIG: readonly [
  EchoRoundConfig,
  EchoRoundConfig,
  EchoRoundConfig,
] = [
  {
    roundIndex: 0,
    sequenceLength: 3,
    stepIntervalMs: 800,
    holdDurationMs: 650,
    dissolveDurationMs: 850,
    difficultyLabel: 'Easy',
  },
  {
    roundIndex: 1,
    sequenceLength: 5,
    stepIntervalMs: 650,
    holdDurationMs: 650,
    dissolveDurationMs: 850,
    difficultyLabel: 'Medium',
  },
  {
    roundIndex: 2,
    sequenceLength: 7,
    stepIntervalMs: 550,
    holdDurationMs: 700,
    dissolveDurationMs: 850,
    difficultyLabel: 'Challenging',
  },
] as const;

export const ECHO_CONFIG = {
  configVersion: ECHO_CONFIG_VERSION,
  layoutId: ECHO_LAYOUT_ID,
  totalRounds: 3,
  nodeCount: 9,

  /** Normalized geometry proportions relative to boardSize */
  visualRadiusRatio: 0.068,
  hitRadiusRatio: 0.092,
  magneticRadiusRatio: 0.135,
  /** Maximum magnetic bend factor [0..1] applied symmetrically to all candidate nodes */
  maxMagneticPull: 0.42,
  /** Minimum clearance from a chord A->B to any unrelated node, as a multiple of hitRadiusRatio */
  minChordClearanceMultiplier: 1.15,

  /** Choreography timings (ms) */
  initialPrimeDelayMs: 320,
  /** Trigger echo_dissolve.mp3 220ms early to compensate for its 239ms measured leading silence */
  dissolveAudioLeadMs: 220,
  dissolveAudioFadeOutMs: 220,
  roundSuccessHoldMs: 1100,
  finalRoundSuccessHoldMs: 1200,
  roundFailureHoldMs: 1050,
  interRoundClearPauseMs: 350,
  trailRetractMs: 140,

  /** Feature toggle for pentatonic pitch shifting on echo_node.mp3 (gracefully falls back to 1.0x) */
  enableMusicalPitchShift: true,
} as const;

export function getEchoGeometryRadii(boardSize: number): EchoGeometryRadii {
  const safeSize = Math.max(180, boardSize);
  return {
    visualRadius: safeSize * ECHO_CONFIG.visualRadiusRatio,
    hitRadius: safeSize * ECHO_CONFIG.hitRadiusRatio,
    magneticRadius: safeSize * ECHO_CONFIG.magneticRadiusRatio,
  };
}
