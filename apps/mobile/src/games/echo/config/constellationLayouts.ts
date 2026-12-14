import { EchoNodeId, EchoNodeSpec, EchoPoint, ProjectedEchoNode } from '../engine/types';

/**
 * Curated 9-node organic constellation (single source of truth for rendering,
 * SVG connections, hit detection, magnetic snapping, and accessibility overlays).
 *
 * Minimum pairwise normalized distance is >= 0.28 (~92 dp on a 330 dp board),
 * guaranteeing non-overlapping touch targets and generous negative space.
 */
export const CONSTELLATION_V1_NODES: readonly EchoNodeSpec[] = [
  {
    id: 'n0',
    index: 0,
    nx: 0.22,
    ny: 0.16,
    noteName: 'E3',
    playbackRate: 0.63,
    label: 'Node 1, upper left',
  },
  {
    id: 'n1',
    index: 1,
    nx: 0.52,
    ny: 0.13,
    noteName: 'G3',
    playbackRate: 0.749,
    label: 'Node 2, upper center',
  },
  {
    id: 'n2',
    index: 2,
    nx: 0.81,
    ny: 0.19,
    noteName: 'A3',
    playbackRate: 0.841,
    label: 'Node 3, upper right',
  },
  {
    id: 'n3',
    index: 3,
    nx: 0.15,
    ny: 0.48,
    noteName: 'C4',
    playbackRate: 1.0,
    label: 'Node 4, middle left',
  },
  {
    id: 'n4',
    index: 4,
    nx: 0.49,
    ny: 0.46,
    noteName: 'D4',
    playbackRate: 1.122,
    label: 'Node 5, center',
  },
  {
    id: 'n5',
    index: 5,
    nx: 0.85,
    ny: 0.49,
    noteName: 'E4',
    playbackRate: 1.26,
    label: 'Node 6, middle right',
  },
  {
    id: 'n6',
    index: 6,
    nx: 0.22,
    ny: 0.81,
    noteName: 'G4',
    playbackRate: 1.498,
    label: 'Node 7, lower left',
  },
  {
    id: 'n7',
    index: 7,
    nx: 0.52,
    ny: 0.86,
    noteName: 'A4',
    playbackRate: 1.682,
    label: 'Node 8, lower center',
  },
  {
    id: 'n8',
    index: 8,
    nx: 0.82,
    ny: 0.8,
    noteName: 'C5',
    playbackRate: 2.0,
    label: 'Node 9, lower right',
  },
] as const;

export const CONSTELLATION_NODE_MAP: Readonly<Record<EchoNodeId, EchoNodeSpec>> = {
  n0: CONSTELLATION_V1_NODES[0],
  n1: CONSTELLATION_V1_NODES[1],
  n2: CONSTELLATION_V1_NODES[2],
  n3: CONSTELLATION_V1_NODES[3],
  n4: CONSTELLATION_V1_NODES[4],
  n5: CONSTELLATION_V1_NODES[5],
  n6: CONSTELLATION_V1_NODES[6],
  n7: CONSTELLATION_V1_NODES[7],
  n8: CONSTELLATION_V1_NODES[8],
};

export function projectNode(
  node: EchoNodeSpec,
  boardSize: number
): ProjectedEchoNode {
  return {
    ...node,
    x: node.nx * boardSize,
    y: node.ny * boardSize,
  };
}

export function projectAllNodes(boardSize: number): readonly ProjectedEchoNode[] {
  return CONSTELLATION_V1_NODES.map((node) => projectNode(node, boardSize));
}

export function getProjectedNodeMap(
  boardSize: number
): Readonly<Record<EchoNodeId, ProjectedEchoNode>> {
  return {
    n0: projectNode(CONSTELLATION_V1_NODES[0], boardSize),
    n1: projectNode(CONSTELLATION_V1_NODES[1], boardSize),
    n2: projectNode(CONSTELLATION_V1_NODES[2], boardSize),
    n3: projectNode(CONSTELLATION_V1_NODES[3], boardSize),
    n4: projectNode(CONSTELLATION_V1_NODES[4], boardSize),
    n5: projectNode(CONSTELLATION_V1_NODES[5], boardSize),
    n6: projectNode(CONSTELLATION_V1_NODES[6], boardSize),
    n7: projectNode(CONSTELLATION_V1_NODES[7], boardSize),
    n8: projectNode(CONSTELLATION_V1_NODES[8], boardSize),
  };
}

export interface QuadraticSegmentGeometry {
  from: EchoPoint;
  control: EchoPoint;
  to: EchoPoint;
  pathD: string;
  lengthEstimate: number;
}

/**
 * Computes a gentle, unambiguous quadratic Bezier curve between two nodes.
 * Slight perpendicular bow (~9% of chord length) gives pathways an organic
 * living-energy feel without curving into neighboring nodes.
 */
export function buildCurvedSegment(
  from: EchoPoint,
  to: EchoPoint,
  bowSign: 1 | -1 = 1
): QuadraticSegmentGeometry {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const chord = Math.hypot(dx, dy);

  if (chord < 0.001) {
    return {
      from,
      control: { x: from.x, y: from.y },
      to,
      pathD: `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} L ${to.x.toFixed(1)} ${to.y.toFixed(1)}`,
      lengthEstimate: 0,
    };
  }

  const midX = (from.x + to.x) * 0.5;
  const midY = (from.y + to.y) * 0.5;
  const bow = Math.min(20, chord * 0.09) * bowSign;
  const nx = (-dy / chord) * bow;
  const ny = (dx / chord) * bow;
  const control = { x: midX + nx, y: midY + ny };

  // Fast 2-segment chord/control upper-average arc-length approximation
  const c1 = Math.hypot(control.x - from.x, control.y - from.y);
  const c2 = Math.hypot(to.x - control.x, to.y - control.y);
  const lengthEstimate = (chord + c1 + c2) * 0.5;

  const pathD = `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} Q ${control.x.toFixed(1)} ${control.y.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;

  return { from, control, to, pathD, lengthEstimate };
}

/** Evaluates a point on a quadratic Bezier at parameter t in [0..1] */
export function evalQuadraticPoint(
  from: EchoPoint,
  control: EchoPoint,
  to: EchoPoint,
  t: number
): EchoPoint {
  const u = 1 - t;
  return {
    x: u * u * from.x + 2 * u * t * control.x + t * t * to.x,
    y: u * u * from.y + 2 * u * t * control.y + t * t * to.y,
  };
}
