import { ECHO_CONFIG } from '../config/echoConfig';
import {
  EchoNodeId,
  EchoPoint,
  MagneticSnapSample,
  ProjectedEchoNode,
} from './types';

/**
 * Returns the nearest node within hitRadius of a single touch point, or null.
 */
export function findNodeAtPoint(
  point: EchoPoint,
  nodes: readonly ProjectedEchoNode[],
  hitRadius: number,
  excludedIds?: ReadonlySet<EchoNodeId>
): EchoNodeId | null {
  let bestId: EchoNodeId | null = null;
  let bestDist = hitRadius;

  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    if (excludedIds && excludedIds.has(node.id)) continue;
    const dist = Math.hypot(point.x - node.x, point.y - node.y);
    if (dist <= bestDist) {
      bestDist = dist;
      bestId = node.id;
    }
  }

  return bestId;
}

export interface SegmentNodeHit {
  nodeId: EchoNodeId;
  /** Parameter t in [0..1] along the segment where the path first reaches closest approach */
  t: number;
  distance: number;
}

/**
 * Robust segment-to-circle hit detection for continuous finger tracing.
 * Detects every unselected node whose hit circle is intersected by segment P0 -> P1,
 * sorted strictly in chronological movement order (ascending t along P0 -> P1).
 */
export function findCrossedNodesOnSegment(
  prev: EchoPoint,
  curr: EchoPoint,
  nodes: readonly ProjectedEchoNode[],
  hitRadius: number,
  excludedIds?: ReadonlySet<EchoNodeId>
): readonly SegmentNodeHit[] {
  const dx = curr.x - prev.x;
  const dy = curr.y - prev.y;
  const lenSq = dx * dx + dy * dy;

  const hits: SegmentNodeHit[] = [];

  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    if (excludedIds && excludedIds.has(node.id)) continue;

    let t = 0;
    if (lenSq > 1e-6) {
      t = ((node.x - prev.x) * dx + (node.y - prev.y) * dy) / lenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
    }

    const closestX = prev.x + t * dx;
    const closestY = prev.y + t * dy;
    const dist = Math.hypot(node.x - closestX, node.y - closestY);

    if (dist <= hitRadius) {
      hits.push({ nodeId: node.id, t, distance: dist });
    }
  }

  if (hits.length > 1) {
    hits.sort((a, b) => (a.t !== b.t ? a.t - b.t : a.distance - b.distance));
  }

  return hits;
}

/**
 * Symmetrical, anti-spoiler magnetic attraction for the active finger trail.
 * Applies identical pull toward ANY unselected candidate node within magneticRadius
 * so the player feels tactile gravity without ever leaking which node is correct.
 */
export function computeMagneticTrailTip(
  pointer: EchoPoint,
  nodes: readonly ProjectedEchoNode[],
  magneticRadius: number,
  excludedIds?: ReadonlySet<EchoNodeId>,
  maxPull = ECHO_CONFIG.maxMagneticPull
): MagneticSnapSample {
  let nearest: ProjectedEchoNode | null = null;
  let nearestDist = magneticRadius;

  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    if (excludedIds && excludedIds.has(node.id)) continue;
    const dist = Math.hypot(pointer.x - node.x, pointer.y - node.y);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearest = node;
    }
  }

  if (!nearest || magneticRadius <= 0) {
    return {
      tipX: pointer.x,
      tipY: pointer.y,
      hoverNodeId: null,
      pullStrength: 0,
    };
  }

  // Smooth quadratic ease-in as finger approaches the node center
  const proximity = 1 - nearestDist / magneticRadius;
  const eased = proximity * proximity;
  const pull = Math.min(maxPull, eased * maxPull);

  return {
    tipX: pointer.x + (nearest.x - pointer.x) * pull,
    tipY: pointer.y + (nearest.y - pointer.y) * pull,
    hoverNodeId: nearest.id,
    pullStrength: proximity,
  };
}
