import {
  CONSTELLATION_NODE_MAP,
  CONSTELLATION_V1_NODES,
} from '../config/constellationLayouts';
import { ECHO_CONFIG, ECHO_ROUNDS_CONFIG } from '../config/echoConfig';
import { EchoChallengeSet, EchoNodeId } from './types';

export interface SequenceValidationIssue {
  code:
    | 'invalid_length'
    | 'invalid_node_id'
    | 'duplicate_node'
    | 'chord_collision';
  message: string;
}

export interface SequenceValidationResult {
  valid: boolean;
  issues: readonly SequenceValidationIssue[];
}

/**
 * Shortest Euclidean distance from point P to line segment A-B in normalized [0..1] space.
 */
export function pointToSegmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) {
    return Math.hypot(px - ax, py - ay);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

/**
 * Validates a single Echo sequence for exact length, valid node IDs, uniqueness,
 * and minimum chord clearance from every unrelated constellation node.
 */
export function validateEchoSequence(
  sequence: readonly EchoNodeId[],
  expectedLength: number,
  minClearance = ECHO_CONFIG.hitRadiusRatio *
    ECHO_CONFIG.minChordClearanceMultiplier
): SequenceValidationResult {
  const issues: SequenceValidationIssue[] = [];

  if (sequence.length !== expectedLength) {
    issues.push({
      code: 'invalid_length',
      message: `Expected sequence length ${expectedLength}, got ${sequence.length}.`,
    });
  }

  const seen = new Set<EchoNodeId>();
  for (const id of sequence) {
    if (!CONSTELLATION_NODE_MAP[id]) {
      issues.push({
        code: 'invalid_node_id',
        message: `Unknown node ID "${String(id)}".`,
      });
      continue;
    }
    if (seen.has(id)) {
      issues.push({
        code: 'duplicate_node',
        message: `Duplicate node "${id}" in sequence.`,
      });
    }
    seen.add(id);
  }

  for (let i = 0; i < sequence.length - 1; i += 1) {
    const a = CONSTELLATION_NODE_MAP[sequence[i]];
    const b = CONSTELLATION_NODE_MAP[sequence[i + 1]];
    if (!a || !b) continue;

    for (const candidate of CONSTELLATION_V1_NODES) {
      if (candidate.id === a.id || candidate.id === b.id) continue;
      const dist = pointToSegmentDistance(
        candidate.nx,
        candidate.ny,
        a.nx,
        a.ny,
        b.nx,
        b.ny
      );
      if (dist < minClearance) {
        issues.push({
          code: 'chord_collision',
          message: `Segment ${a.id}->${b.id} passes too close to ${candidate.id} (dist=${dist.toFixed(3)} < ${minClearance.toFixed(3)}).`,
        });
      }
    }
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}

export function validateEchoChallengeSet(
  challenge: EchoChallengeSet
): SequenceValidationResult {
  const allIssues: SequenceValidationIssue[] = [];

  for (let i = 0; i < ECHO_ROUNDS_CONFIG.length; i += 1) {
    const seq = challenge.rounds[i];
    const cfg = ECHO_ROUNDS_CONFIG[i];
    const res = validateEchoSequence(seq, cfg.sequenceLength);
    for (const issue of res.issues) {
      allIssues.push({
        ...issue,
        message: `[${challenge.challengeId} R${i + 1}] ${issue.message}`,
      });
    }
  }

  return {
    valid: allIssues.length === 0,
    issues: allIssues,
  };
}
