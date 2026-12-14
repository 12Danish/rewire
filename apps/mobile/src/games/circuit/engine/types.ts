/**
 * Cardinal directions encoded as quarter-turns clockwise from North:
 * 0 = North, 1 = East, 2 = South, 3 = West
 */
export type Direction = 0 | 1 | 2 | 3;

/**
 * Clockwise quarter-turn orientation: 0 = 0deg, 1 = 90deg, 2 = 180deg, 3 = 270deg
 */
export type Orientation = 0 | 1 | 2 | 3;

export type TileKind = 'source' | 'bulb' | 'straight' | 'elbow' | 'tee';

export interface GridPos {
  row: number;
  col: number;
}

export interface CircuitTileDef {
  row: number;
  col: number;
  kind: TileKind;
  initialOrientation: Orientation;
  fixed: boolean;
}

export interface CircuitTileState {
  row: number;
  col: number;
  kind: TileKind;
  orientation: Orientation;
  fixed: boolean;
}

export interface CircuitMove {
  row: number;
  col: number;
}

export interface CircuitBoardState {
  puzzleId: string;
  puzzleVersion: number;
  rows: number;
  cols: number;
  sourcePos: GridPos;
  bulbPos: GridPos;
  tiles: readonly CircuitTileState[];
  moves: readonly CircuitMove[];
  moveCount: number;
}

export interface EnergizedEdge {
  from: GridPos;
  to: GridPos;
  direction: Direction;
  hopDistance: number;
}

export interface ConnectivityResult {
  /** Keys formatted as "row,col" for all tiles currently reachable from source */
  energizedTileKeys: ReadonlySet<string>;
  /** Directed BFS edges showing exact electrical flow order & direction */
  energizedEdges: readonly EnergizedEdge[];
  /** Shortest hop distance from source ("0,0" => 0) for each energized tile */
  hopDistances: Readonly<Record<string, number>>;
  /** Direction through which electricity first enters each tile (null at source) */
  entryDirectionByTile: Readonly<Record<string, Direction | null>>;
  /** Outgoing energized directions per tile for directional pulse rendering */
  outgoingDirectionsByTile: Readonly<Record<string, readonly Direction[]>>;
  energizedCount: number;
  bulbReached: boolean;
}

export interface CircuitScoringConfig {
  optimalMoves: number;
  threeStarMaxMoves: number;
  twoStarMaxMoves: number;
  maxStars: 3;
}

export interface CircuitScoreOutcome {
  earnedStars: 1 | 2 | 3;
  maxStars: 3;
  normalizedScore: number;
  moveCount: number;
  elapsedMs: number;
  isOptimal: boolean;
  tierLabel: 'Optimal' | 'Efficient' | 'Solved';
}

export interface CircuitPuzzleDefinition {
  puzzleId: string;
  puzzleVersion: number;
  stageNumber: number;
  title: string;
  tagline: string;
  difficulty: 'medium';
  rows: number;
  cols: number;
  sourcePos: GridPos;
  bulbPos: GridPos;
  /** First rotatable tile highlighted during the non-blocking 2-second tutorial */
  tutorialTargetPos: GridPos;
  tiles: readonly CircuitTileDef[];
  referenceSolutionMoves: readonly CircuitMove[];
  scoring: CircuitScoringConfig;
}

export interface CircuitValidationResult {
  valid: boolean;
  errors: string[];
  initialSolved: boolean;
  initialEnergizedCount: number;
  referenceSolutionValid: boolean;
  referenceMoveCount: number;
}
