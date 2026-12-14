import { colors } from '@/theme';

export type SignalMode = 'color' | 'symbol';

export type SignalColorId = 'red' | 'blue' | 'gold';

export type SignalDirectionId = 'left' | 'up' | 'right';

export type SignalAnswerId = SignalColorId | SignalDirectionId;

export interface SignalRound {
  index: number;
  mode: SignalMode;
  wordText: string;
  stimulusColorId?: SignalColorId;
  stimulusDirectionId?: SignalDirectionId;
  correctAnswerId: SignalAnswerId;
}

export interface GuestSignalResult {
  schemaVersion: 1;
  attemptId: string;
  exerciseId: 'signal';
  exerciseVersion: 1;
  mode: SignalMode;
  roundsTotal: 7;
  roundsCorrect: number;
  accuracyPct: number;
  durationMs: number;
  completed: true;
  provisionalXp: number;
  completedAt: string;
}

export const SIGNAL_ROUNDS_TOTAL = 7;
export const SIGNAL_STAGE_BASE_XP = 120;

export function computeSignalXp(accuracyPct: number): number {
  const clamped = Math.max(0, Math.min(100, accuracyPct));
  if (clamped <= 0) return 0;
  return Math.max(40, Math.round(SIGNAL_STAGE_BASE_XP * (0.5 + 0.5 * (clamped / 100))));
}

export function parseGuestSignalResult(
  json: string | null
): GuestSignalResult | null {
  if (!json) return null;
  try {
    const parsed = JSON.parse(json) as Partial<GuestSignalResult>;
    if (
      parsed &&
      parsed.exerciseId === 'signal' &&
      typeof parsed.attemptId === 'string' &&
      typeof parsed.roundsCorrect === 'number' &&
      typeof parsed.roundsTotal === 'number' &&
      typeof parsed.accuracyPct === 'number' &&
      typeof parsed.durationMs === 'number' &&
      typeof parsed.provisionalXp === 'number'
    ) {
      return parsed as GuestSignalResult;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Generates an RFC-4122 v4 UUID string without requiring native crypto globals,
 * compatible with iOS, Android, Expo Web, and FastAPI Pydantic UUID validation.
 */
export function generateUuidV4(): string {
  const bytes = new Array<number>(16);
  for (let i = 0; i < 16; i += 1) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = bytes.map((b) => b.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join(''),
  ].join('-');
}

export interface SignalColorSpec {
  id: SignalColorId;
  label: string;
  word: string;
  inkHex: string;
  swatchHex: string;
}

export const SIGNAL_COLOR_LIST: SignalColorSpec[] = [
  {
    id: 'red',
    label: 'Red',
    word: 'RED',
    inkHex: colors.brand.vermilion,
    swatchHex: colors.brand.vermilion,
  },
  {
    id: 'blue',
    label: 'Blue',
    word: 'BLUE',
    inkHex: colors.brand.cobalt,
    swatchHex: colors.brand.cobalt,
  },
  {
    id: 'gold',
    label: 'Yellow',
    word: 'YELLOW',
    // Deepened Bauhaus gold for WCAG AA contrast on #FAF7EF Warm Surface
    inkHex: '#B88414',
    swatchHex: colors.brand.mustard,
  },
];

export const SIGNAL_COLOR_META: Record<SignalColorId, SignalColorSpec> = {
  red: SIGNAL_COLOR_LIST[0],
  blue: SIGNAL_COLOR_LIST[1],
  gold: SIGNAL_COLOR_LIST[2],
};

export interface SignalDirectionSpec {
  id: SignalDirectionId;
  label: string;
  word: string;
}

export const SIGNAL_DIRECTION_LIST: SignalDirectionSpec[] = [
  { id: 'left', label: 'Left', word: 'LEFT' },
  { id: 'up', label: 'Up', word: 'UP' },
  { id: 'right', label: 'Right', word: 'RIGHT' },
];

export const SIGNAL_DIRECTION_META: Record<SignalDirectionId, SignalDirectionSpec> = {
  left: SIGNAL_DIRECTION_LIST[0],
  up: SIGNAL_DIRECTION_LIST[1],
  right: SIGNAL_DIRECTION_LIST[2],
};
