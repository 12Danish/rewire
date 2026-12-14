import { Direction, GridPos, Orientation, TileKind } from './types';

export const ALL_DIRECTIONS: readonly Direction[] = [0, 1, 2, 3] as const;

export const DIRECTION_NAMES: Readonly<Record<Direction, string>> = {
  0: 'North',
  1: 'East',
  2: 'South',
  3: 'West',
};

export const OPPOSITE_DIRECTION: Readonly<Record<Direction, Direction>> = {
  0: 2,
  1: 3,
  2: 0,
  3: 1,
};

export const DIRECTION_DELTA: Readonly<
  Record<Direction, { dr: number; dc: number }>
> = {
  0: { dr: -1, dc: 0 },
  1: { dr: 0, dc: 1 },
  2: { dr: 1, dc: 0 },
  3: { dr: 0, dc: -1 },
};

/**
 * Canonical unrotated (orientation = 0) connection ports per tile kind.
 * - source: East (1)
 * - bulb: North (0)
 * - straight: North-South (0, 2)
 * - elbow: North-East (0, 1)
 * - tee: North-East-South (0, 1, 2)
 */
export const BASE_PORTS: Readonly<Record<TileKind, readonly Direction[]>> = {
  source: [1],
  bulb: [0],
  straight: [0, 2],
  elbow: [0, 1],
  tee: [0, 1, 2],
};

export function posKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function gridIndex(row: number, col: number, cols: number): number {
  return row * cols + col;
}

export function isValidOrientation(value: number): value is Orientation {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

export function normalizeOrientation(turns: number): Orientation {
  const mod = ((turns % 4) + 4) % 4;
  return mod as Orientation;
}

export function getRotatedPorts(
  kind: TileKind,
  orientation: Orientation
): readonly Direction[] {
  const base = BASE_PORTS[kind];
  return base.map((dir) => normalizeOrientation(dir + orientation) as Direction);
}

export function hasPort(
  kind: TileKind,
  orientation: Orientation,
  direction: Direction
): boolean {
  const base = BASE_PORTS[kind];
  for (let i = 0; i < base.length; i += 1) {
    if (normalizeOrientation(base[i] + orientation) === direction) {
      return true;
    }
  }
  return false;
}

export function getNeighborPos(
  pos: GridPos,
  direction: Direction,
  rows: number,
  cols: number
): GridPos | null {
  const { dr, dc } = DIRECTION_DELTA[direction];
  const nr = pos.row + dr;
  const nc = pos.col + dc;
  if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
    return null;
  }
  return { row: nr, col: nc };
}
