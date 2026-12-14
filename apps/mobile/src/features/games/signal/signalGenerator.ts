import {
  SIGNAL_COLOR_LIST,
  SIGNAL_COLOR_META,
  SIGNAL_DIRECTION_LIST,
  SIGNAL_DIRECTION_META,
  SIGNAL_ROUNDS_TOTAL,
  SignalAnswerId,
  SignalColorId,
  SignalDirectionId,
  SignalMode,
  SignalRound,
} from './types';

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Checks that no more than 2 adjacent targets are identical and all 3 targets appear.
 */
function hasValidTargetSequence<T extends SignalAnswerId>(
  sequence: readonly T[],
  targets: readonly T[]
): boolean {
  for (let i = 2; i < sequence.length; i += 1) {
    if (sequence[i] === sequence[i - 1] && sequence[i] === sequence[i - 2]) {
      return false;
    }
  }
  return targets.every((target) => sequence.includes(target));
}

function buildTargetSequence<T extends SignalAnswerId>(
  targets: readonly T[],
  count: number,
  rng: () => number
): T[] {
  // Base balanced bag guaranteeing every target appears when count >= targets.length
  const bag: T[] = [];
  for (let i = 0; i < count; i += 1) {
    bag.push(targets[i % targets.length]);
  }

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const candidate = shuffle(bag, rng);
    if (hasValidTargetSequence(candidate, targets)) {
      return candidate;
    }
  }

  // Deterministic safe fallback (interleaved rotation, never 3-in-a-row)
  return bag;
}

/**
 * Generates incongruent Stroop / Directional interference rounds.
 * - 100% incongruent (word never matches correct ink/direction)
 * - Max 2 consecutive rounds share the same answer target
 * - Balanced representation of all 3 targets
 */
export function generateSignalRounds(
  mode: SignalMode,
  count: number = SIGNAL_ROUNDS_TOTAL,
  rng: () => number = Math.random
): SignalRound[] {
  if (mode === 'symbol') {
    const targetIds = SIGNAL_DIRECTION_LIST.map((d) => d.id);
    const chosenTargets = buildTargetSequence<SignalDirectionId>(targetIds, count, rng);

    return chosenTargets.map((arrowDir, index) => {
      const conflictingWords = targetIds.filter((id) => id !== arrowDir);
      const wordDir = pickRandom(conflictingWords, rng);
      return {
        index,
        mode: 'symbol',
        wordText: SIGNAL_DIRECTION_META[wordDir].word,
        stimulusDirectionId: arrowDir,
        correctAnswerId: arrowDir,
      };
    });
  }

  const targetIds = SIGNAL_COLOR_LIST.map((c) => c.id);
  const chosenTargets = buildTargetSequence<SignalColorId>(targetIds, count, rng);

  return chosenTargets.map((inkColor, index) => {
    const conflictingWords = targetIds.filter((id) => id !== inkColor);
    const wordColor = pickRandom(conflictingWords, rng);
    return {
      index,
      mode: 'color',
      wordText: SIGNAL_COLOR_META[wordColor].word,
      stimulusColorId: inkColor,
      correctAnswerId: inkColor,
    };
  });
}
