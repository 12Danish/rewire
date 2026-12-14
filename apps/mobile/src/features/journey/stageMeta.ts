import { StageNode } from '@/api/client';

export interface StageDisplayMeta {
  shortTitle: string;
  pillarLabel: string;
  noodleLine: string;
}

const STAGE_META_MAP: Record<number, StageDisplayMeta> = {
  1: {
    shortTitle: 'circuit.',
    pillarLabel: 'Spatial Reasoning',
    noodleLine: 'Make the connection!',
  },
  2: {
    shortTitle: 'Deduction.',
    pillarLabel: 'Structured Logic',
    noodleLine: 'Ready for the next one?',
  },
  3: {
    shortTitle: 'First Principles.',
    pillarLabel: 'Creative Synthesis',
    noodleLine: "Let's make some connections.",
  },
  4: {
    shortTitle: 'Steelman.',
    pillarLabel: 'Focus & Signal',
    noodleLine: 'One thought at a time.',
  },
  5: {
    shortTitle: 'Consequences.',
    pillarLabel: 'Structured Logic',
    noodleLine: 'Look at you go!',
  },
};

const PILLAR_FALLBACK: Record<StageNode['pillar'], string> = {
  focus: 'Focus & Signal',
  logic: 'Structured Logic',
  synthesis: 'Creative Synthesis',
};

export const ALL_CLEARED_NOODLE_LINE = 'Look at you go!';

export function getStageMeta(
  stageNumber: number,
  pillar?: StageNode['pillar'],
  fallbackTitle?: string
): StageDisplayMeta {
  const mapped = STAGE_META_MAP[stageNumber];
  if (mapped) return mapped;

  return {
    shortTitle: fallbackTitle ? `${fallbackTitle}.` : `Stage ${stageNumber}.`,
    pillarLabel: pillar ? PILLAR_FALLBACK[pillar] : 'Independent Thinking',
    noodleLine: 'Ready for the next one?',
  };
}

/**
 * Star rating thresholds:
 * null or <= 0% -> 0 stars (stage not passed)
 * >= 75% -> 3 stars
 * 31%..74% -> 2 stars
 * 1%..30% -> 1 star
 */
export function getStars(bestScore: number | null): number {
  if (bestScore === null || bestScore <= 0) return 0;
  if (bestScore >= 75) return 3;
  if (bestScore > 30) return 2;
  return 1;
}

export function formatStarLabel(stars: number): string {
  return `${stars} ${stars === 1 ? 'star' : 'stars'}`;
}
