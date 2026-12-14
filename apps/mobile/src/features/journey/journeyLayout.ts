import { StageNode } from '@/api/client';

/** Exact natural dimensions of journey-map-background.png (scaled from 941x1672). */
export const BG_ASPECT_RATIO = 941 / 1672;
export const NODE_RADIUS = 35;
export const MILESTONE_RADIUS = 42;

export interface Point2D {
  x: number;
  y: number;
}

export interface PositionedStageNode {
  stage: StageNode;
  index: number;
  cx: number;
  cy: number;
  radius: number;
  isMilestone: boolean;
  noodleAnchor: Point2D;
  noodleSide: 'left' | 'right';
}

export interface RoadSegment {
  fromStageNumber: number;
  toStageNumber: number;
  index: number;
  d: string;
  length: number;
  samples: Point2D[];
}

export interface JourneyLayout {
  contentWidth: number;
  canvasHeight: number;
  bgHeight: number;
  bgTop: number;
  nodes: PositionedStageNode[];
  segments: RoadSegment[];
  fullPathD: string;
}

// Horizontal placement ratios carefully tuned against map-bg.png landmarks:
// keeps Observatory (upper-left), Sun (upper-right), and Stairs/Arches (mid-lower-right) clear.
const PRIMARY_X_RATIOS = [0.62, 0.42, 0.7, 0.3, 0.5] as const;
const EXTRA_X_RATIOS = [0.68, 0.34, 0.52] as const;

function getXRatio(index: number): number {
  if (index < PRIMARY_X_RATIOS.length) {
    return PRIMARY_X_RATIOS[index];
  }
  return EXTRA_X_RATIOS[(index - PRIMARY_X_RATIOS.length) % EXTRA_X_RATIOS.length];
}

function evalCubicBezier(
  p0: Point2D,
  cp1: Point2D,
  cp2: Point2D,
  p3: Point2D,
  t: number
): Point2D {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  const a = mt2 * mt;
  const b = 3 * mt2 * t;
  const c = 3 * mt * t2;
  const d = t2 * t;

  return {
    x: a * p0.x + b * cp1.x + c * cp2.x + d * p3.x,
    y: a * p0.y + b * cp1.y + c * cp2.y + d * p3.y,
  };
}

function buildCubicSegment(
  from: PositionedStageNode,
  to: PositionedStageNode,
  index: number
): RoadSegment {
  const p0: Point2D = { x: from.cx, y: from.cy };
  const p3: Point2D = { x: to.cx, y: to.cy };
  const dy = p3.y - p0.y;

  // Vertical-tangent cubic Bézier guarantees C1 smoothness & passes strictly through centers
  const cp1: Point2D = { x: p0.x, y: p0.y + dy * 0.48 };
  const cp2: Point2D = { x: p3.x, y: p3.y - dy * 0.48 };

  const sampleCount = 24;
  const samples: Point2D[] = [];
  let length = 0;
  let prev = p0;

  for (let s = 0; s <= sampleCount; s += 1) {
    const t = s / sampleCount;
    const pt = evalCubicBezier(p0, cp1, cp2, p3, t);
    samples.push(pt);
    if (s > 0) {
      length += Math.hypot(pt.x - prev.x, pt.y - prev.y);
      prev = pt;
    }
  }

  const d = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${cp1.x.toFixed(
    1
  )} ${cp1.y.toFixed(1)}, ${cp2.x.toFixed(1)} ${cp2.y.toFixed(
    1
  )}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;

  return {
    fromStageNumber: from.stage.stage_number,
    toStageNumber: to.stage.stage_number,
    index,
    d,
    length: Math.max(1, length),
    samples,
  };
}

export function computeJourneyLayout(
  stages: StageNode[],
  availableWidth: number
): JourneyLayout {
  const contentWidth = Math.max(300, Math.min(availableWidth, 480));
  const bgHeight = Math.round(contentWidth / BG_ASPECT_RATIO);

  const topPad = 84;
  const rowGap = 156;
  const milestoneExtraGap = 14;
  const bottomPad = 136;

  const nodes: PositionedStageNode[] = stages.map((stage, index) => {
    const isMilestone = index === stages.length - 1 && stages.length >= 2;
    const radius = isMilestone ? MILESTONE_RADIUS : NODE_RADIUS;
    const xRatio = getXRatio(index);
    const horizontalMargin = Math.max(radius + 26, contentWidth * 0.17);
    const usableSpan = contentWidth - horizontalMargin * 2;
    const cx = Math.round(horizontalMargin + usableSpan * xRatio);
    const cy = Math.round(
      topPad + index * rowGap + (isMilestone && index > 0 ? milestoneExtraGap : 0)
    );

    // Place Noodle companion on the open side opposite the node
    const noodleSide: 'left' | 'right' = xRatio < 0.48 ? 'right' : 'left';
    const offset = isMilestone ? 116 : 108;
    const rawNoodleX = noodleSide === 'right' ? cx + offset : cx - offset;
    const noodleX = Math.max(54, Math.min(contentWidth - 54, rawNoodleX));

    return {
      stage,
      index,
      cx,
      cy,
      radius,
      isMilestone,
      noodleAnchor: { x: noodleX, y: cy - 6 },
      noodleSide,
    };
  });

  const lastNodeCy = nodes.length > 0 ? nodes[nodes.length - 1].cy : topPad;
  const canvasHeight = Math.max(bgHeight + 56, lastNodeCy + bottomPad);
  const bgTop = Math.max(0, canvasHeight - bgHeight);

  const segments: RoadSegment[] = [];
  for (let i = 0; i < nodes.length - 1; i += 1) {
    segments.push(buildCubicSegment(nodes[i], nodes[i + 1], i));
  }

  let fullPathD = '';
  if (nodes.length > 0) {
    fullPathD = `M ${nodes[0].cx.toFixed(1)} ${nodes[0].cy.toFixed(1)}`;
    for (const seg of segments) {
      // Append only the C ... part cleanly after initial M
      const curvePart = seg.d.slice(seg.d.indexOf(' C '));
      fullPathD += curvePart;
    }
  }

  return {
    contentWidth,
    canvasHeight,
    bgHeight,
    bgTop,
    nodes,
    segments,
    fullPathD,
  };
}
