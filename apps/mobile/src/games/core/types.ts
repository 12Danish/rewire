export type GameType = 'circuit' | 'echo' | 'deduction' | 'first_principles' | 'steelman' | 'consequences';

export type GameLifecycle =
  | 'initializing'
  | 'tutorial'
  | 'playing'
  | 'completing'
  | 'completed'
  | 'abandoned';

export interface GameSessionState {
  sessionId: string;
  stageNumber: number;
  gameType: GameType;
  puzzleId: string;
  puzzleVersion: number;
  lifecycle: GameLifecycle;
  /** Accumulated active milliseconds prior to the current running span */
  accumulatedActiveMs: number;
  /** Monotonic timestamp (ms) when the current active span began, or null when paused/ended */
  activeSpanStartMs: number | null;
  isPaused: boolean;
  /** Guards against duplicate completion callbacks/submissions */
  completionCommitted: boolean;
  completedAtIso: string | null;
}

export interface GameResultMetric {
  label: string;
  value: string;
}

export interface SkillContributionSummary {
  dimension: string;
  name: string;
  points: number;
}

export interface UnlockedAchievementSummary {
  id: string;
  name: string;
  description: string;
  icon_key: string;
}

/**
 * Game-agnostic completion contract consumed by StageCompletionCelebration.
 * Works for both guest first-launch runs and authenticated progression runs.
 */
export interface StageCompletionContract {
  sessionId: string;
  stageNumber: number;
  stageLabel: string;
  stageDisplayName: string;
  gameType: GameType;
  earnedStars: number;
  maxStars: number;
  earnedXp: number;
  cognitivePointsEarned?: number;
  headline: string;
  subtitle?: string;
  metrics: GameResultMetric[];
  skillContributions?: SkillContributionSummary[];
  isReplayWithoutGain?: boolean;
  isPersonalBest?: boolean;
  newlyUnlockedAchievements?: UnlockedAchievementSummary[];
  isProvisional?: boolean;
  shouldShowPaywall?: boolean;
  mentalPowerGainPct?: number;
  nextStageAvailable: boolean;
}
