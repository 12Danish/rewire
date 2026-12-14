import { TIMELINE_MS } from '@/features/awakening/constants';

export interface NeuralNode {
  id: number;
  nx: number;
  ny: number;
  hop: number;
  baseRadius: number;
  igniteMs: number;
  isHub: boolean;
}

export interface NeuralEdge {
  id: number;
  from: number;
  to: number;
  /** Quadratic Bezier control point in normalized coordinates */
  cx: number;
  cy: number;
  startMs: number;
  arriveMs: number;
}

export interface NeuralGraph {
  nodes: NeuralNode[];
  edges: NeuralEdge[];
}

// 24 organically placed nodes in normalized screen coordinates (0..1)
// Centered around (0.50, 0.37) so the bottom CTA dock (y > 0.72) stays open and legible.
const RAW_NODES: Array<{
  id: number;
  nx: number;
  ny: number;
  r: number;
}> = [
  // Seed (0)
  { id: 0, nx: 0.5, ny: 0.37, r: 7.5 },

  // Inner ring (1..5)
  { id: 1, nx: 0.34, ny: 0.27, r: 5.5 },
  { id: 2, nx: 0.67, ny: 0.26, r: 5.8 },
  { id: 3, nx: 0.71, ny: 0.44, r: 5.2 },
  { id: 4, nx: 0.51, ny: 0.52, r: 5.8 },
  { id: 5, nx: 0.29, ny: 0.43, r: 5.5 },

  // Mid cortical ring (6..14)
  { id: 6, nx: 0.19, ny: 0.19, r: 4.8 },
  { id: 7, nx: 0.46, ny: 0.16, r: 5.0 },
  { id: 8, nx: 0.78, ny: 0.15, r: 4.6 },
  { id: 9, nx: 0.88, ny: 0.33, r: 4.8 },
  { id: 10, nx: 0.84, ny: 0.56, r: 5.0 },
  { id: 11, nx: 0.65, ny: 0.62, r: 4.8 },
  { id: 12, nx: 0.36, ny: 0.61, r: 5.0 },
  { id: 13, nx: 0.16, ny: 0.55, r: 4.8 },
  { id: 14, nx: 0.12, ny: 0.34, r: 4.8 },

  // Outer periphery (15..23)
  { id: 15, nx: 0.08, ny: 0.11, r: 4.0 },
  { id: 16, nx: 0.31, ny: 0.09, r: 4.2 },
  { id: 17, nx: 0.62, ny: 0.08, r: 4.2 },
  { id: 18, nx: 0.91, ny: 0.12, r: 4.0 },
  { id: 19, nx: 0.93, ny: 0.47, r: 4.2 },
  { id: 20, nx: 0.89, ny: 0.7, r: 4.0 },
  { id: 21, nx: 0.52, ny: 0.7, r: 4.4 },
  { id: 22, nx: 0.18, ny: 0.69, r: 4.2 },
  { id: 23, nx: 0.07, ny: 0.46, r: 4.0 },
];

// 34 organic pathways connecting outward from center
const RAW_EDGE_PAIRS: Array<[number, number, number]> = [
  // Hop 0 -> Hop 1 (curve bend factor)
  [0, 1, 0.04],
  [0, 2, -0.04],
  [0, 3, 0.04],
  [0, 4, -0.03],
  [0, 5, 0.04],

  // Hop 1 -> Hop 2
  [1, 6, -0.04],
  [1, 7, 0.03],
  [1, 14, 0.04],
  [2, 7, -0.03],
  [2, 8, 0.04],
  [2, 9, -0.03],
  [3, 9, 0.03],
  [3, 10, -0.04],
  [3, 11, 0.03],
  [4, 11, -0.03],
  [4, 12, 0.04],
  [5, 12, -0.03],
  [5, 13, 0.04],
  [5, 14, -0.03],

  // Hop 2 -> Hop 3
  [6, 15, 0.03],
  [6, 16, -0.03],
  [7, 16, 0.03],
  [7, 17, -0.03],
  [8, 17, 0.03],
  [8, 18, -0.03],
  [9, 18, 0.03],
  [9, 19, -0.03],
  [10, 19, 0.03],
  [10, 20, -0.03],
  [11, 20, 0.03],
  [11, 21, -0.03],
  [12, 21, 0.03],
  [12, 22, -0.03],
  [13, 22, 0.03],
  [13, 23, -0.03],
  [14, 23, 0.03],
];

function computeControlPoint(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  bend: number
): { cx: number; cy: number } {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  // Perpendicular normal offset for biological curved axons
  return {
    cx: mx - dy * bend * 2.2,
    cy: my + dx * bend * 2.2,
  };
}

function buildNeuralGraph(): NeuralGraph {
  const adj = new Map<number, number[]>();
  RAW_NODES.forEach((n) => adj.set(n.id, []));
  RAW_EDGE_PAIRS.forEach(([u, v]) => {
    adj.get(u)?.push(v);
  });

  // BFS traversal from central seed neuron (0)
  const hopById = new Map<number, number>([[0, 0]]);
  const queue: number[] = [0];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    const currHop = hopById.get(curr)!;
    for (const next of adj.get(curr) ?? []) {
      if (!hopById.has(next)) {
        hopById.set(next, currHop + 1);
        queue.push(next);
      }
    }
  }

  const startBase = TIMELINE_MS.NEURAL_IGNITE_START; // 8000ms
  const hopStepMs = 520; // Hop 0: 8000, Hop 1: ~8550, Hop 2: ~9100, Hop 3: ~9650

  // Deterministic node ignition time based on BFS hop + slight radial angle stagger
  const nodes: NeuralNode[] = RAW_NODES.map((raw) => {
    const hop = hopById.get(raw.id) ?? 3;
    const radialJitter = hop === 0 ? 0 : ((raw.id * 37) % 120) - 40;
    const igniteMs = Math.min(
      TIMELINE_MS.NEURAL_WAVE_END - 40,
      startBase + hop * hopStepMs + radialJitter
    );
    return {
      id: raw.id,
      nx: raw.nx,
      ny: raw.ny,
      hop,
      baseRadius: raw.r,
      igniteMs,
      isHub: hop <= 1,
    };
  });

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const edges: NeuralEdge[] = RAW_EDGE_PAIRS.map(([from, to, bend], idx) => {
    const nFrom = nodeMap.get(from)!;
    const nTo = nodeMap.get(to)!;
    const { cx, cy } = computeControlPoint(
      nFrom.nx,
      nFrom.ny,
      nTo.nx,
      nTo.ny,
      bend
    );

    const startMs = nFrom.igniteMs + 20;
    const arriveMs = Math.max(startMs + 260, nTo.igniteMs);

    return {
      id: idx,
      from,
      to,
      cx,
      cy,
      startMs,
      arriveMs,
    };
  });

  return { nodes, edges };
}

export const NEURAL_GRAPH = buildNeuralGraph();
