import { StageNode } from '@/api/client';

export interface StageDisplayMeta {
  shortTitle: string;
  pillarLabel: string;
  noodleLine: string;
}

const STAGE_META_MAP: Record<number, StageDisplayMeta> = {
  1: {
    shortTitle: 'Signal.',
    pillarLabel: 'Focus & Signal',
    noodleLine: 'Your move!',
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
 * Exact star rating thresholds matching existing progression rules:
 * >= 90 -> 3 stars, >= 70 -> 2 stars, completed otherwise -> 1 star.
 */
export function getStars(bestScore: number | null): number {
  if (bestScore === null) return 0;
  if (bestScore >= 90) return 3;
  if (bestScore >= 70) return 2;
  return 1;
}
