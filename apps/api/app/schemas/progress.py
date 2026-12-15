import uuid
from typing import Literal

from pydantic import BaseModel, Field


class StageNode(BaseModel):
    stage_number: int
    exercise_id: str | None = None
    title: str
    subtitle: str
    pillar: str
    duration_label: str
    xp_reward: int
    requires_pro: bool
    status: str  # "completed" | "skipped" | "current" | "locked" | "pro_locked"
    best_score: int | None = None
    best_stars: int = 0
    max_stars: int = 3
    difficulty: str = "beginner"


class TimelineResponse(BaseModel):
    clarity_points: int
    streak_days: int
    longest_streak: int = 0
    is_lifetime_pro: bool
    baseline_score: int
    clarity_score: int
    mental_power_gain_pct: int
    completed_stages_count: int
    total_stars: int = 0
    max_stars: int = 15
    weekly_free_used: int
    weekly_free_limit: int
    should_show_paywall: bool
    stages: list[StageNode]


class CircuitMoveIn(BaseModel):
    row: int = Field(ge=0, le=10)
    col: int = Field(ge=0, le=10)


class CircuitSubmissionIn(BaseModel):
    puzzle_id: str = Field(..., min_length=1, max_length=64)
    puzzle_version: int = Field(default=1, ge=1, le=20)
    moves: list[CircuitMoveIn] = Field(..., min_length=1, max_length=500)
    elapsed_ms: int = Field(ge=0, le=3_600_000)


class EchoRoundSubmissionIn(BaseModel):
    round_index: int = Field(ge=0, le=10)
    recalled_nodes: list[str] = Field(..., min_length=1, max_length=12)


class EchoSubmissionIn(BaseModel):
    challenge_id: str = Field(..., min_length=1, max_length=64)
    config_version: int = Field(default=1, ge=1, le=20)
    elapsed_ms: int = Field(ge=0, le=3_600_000)
    rounds: list[EchoRoundSubmissionIn] = Field(..., min_length=1, max_length=10)


class CompleteStagePayload(BaseModel):
    score: int = Field(default=85, ge=0, le=100)
    idempotency_key: str | None = Field(default=None, max_length=128)
    tz: str | None = Field(default=None, max_length=64)
    circuit: CircuitSubmissionIn | None = None
    echo: EchoSubmissionIn | None = None
    skipped: bool = False


class SkillContributionOut(BaseModel):
    dimension: str
    name: str
    points: int


class AchievementUnlockOut(BaseModel):
    id: str
    name: str
    description: str
    icon_key: str


class CompleteStageResponse(BaseModel):
    stage_number: int
    score: int
    earned_stars: int = 0
    max_stars: int = 3
    points_earned: int
    cognitive_points_earned: int = 0
    skill_contributions: list[SkillContributionOut] = []
    is_replay_without_gain: bool = False
    newly_unlocked_achievements: list[AchievementUnlockOut] = []
    total_clarity_points: int
    streak_days: int
    clarity_score: int
    mental_power_gain_pct: int
    should_show_paywall: bool


class DailyXpPoint(BaseModel):
    date: str  # YYYY-MM-DD
    day_label: str  # Mon..Sun
    xp: int
    status: str = "missed"  # "completed" | "today" | "missed" | "future"
    is_today: bool = False
    is_future: bool = False


class CognitiveDimensionStat(BaseModel):
    dimension: str
    name: str
    short_label: str
    description: str
    current_score: float | None = None
    previous_week_score: float | None = None
    baseline_score: float | None = None
    assessed: bool = False
    exercise_count: int = 0
    min_exercises: int = 3
    exposure: float = 0.0
    min_exposure: float = 1.0
    training_points: float = 0.0


class CognitiveProfilePayload(BaseModel):
    scoring_version: int = 1
    assessed_count: int = 0
    total_dimensions: int = 6
    chapter1_completed: int = 0
    chapter1_total: int = 5
    has_weekly_comparison: bool = False
    has_baseline: bool = False
    insight: str | None = None
    tooltip: str = (
        "Each skill starts from your answers to the opening questions, then moves with your best "
        "results in the games that train it. "
        "It is not an IQ test or clinical assessment."
    )
    dimensions: list[CognitiveDimensionStat]


class AchievementItemOut(BaseModel):
    id: str
    name: str
    description: str
    condition_type: str
    threshold: int
    icon_key: str
    display_order: int
    unlocked: bool
    unlocked_at: str | None = None
    unlock_source: str | None = None
    celebrated: bool = False
    progress_value: int = 0


class StatsResponse(BaseModel):
    display_name: str
    email: str
    member_since: str
    is_lifetime_pro: bool
    current_chapter_label: str
    total_xp: int
    total_workouts: int
    total_stars: int
    max_stars: int
    current_streak: int
    longest_streak: int
    checkin_dates: list[str]
    weekly_xp: list[DailyXpPoint]
    week_total_xp: int
    streak_strip: list[DailyXpPoint]
    cognitive_profile: CognitiveProfilePayload
    achievements: list[AchievementItemOut]


class AckAchievementsPayload(BaseModel):
    achievement_ids: list[str] = Field(..., min_length=1, max_length=20)


class GuestSyncPayload(BaseModel):
    attempt_id: uuid.UUID
    game_type: Literal["circuit"] = "circuit"
    puzzle_id: str = Field(default="circuit_001", min_length=1, max_length=64)
    puzzle_version: int = Field(default=1, ge=1, le=20)
    moves: list[CircuitMoveIn] = Field(default_factory=list, max_length=500)
    elapsed_ms: int = Field(default=0, ge=0, le=3_600_000)
    skipped: bool = False


class GuestSyncResponse(BaseModel):
    synced: bool
    applied: bool
    reason: str
    stage_number: int = 1
    score: int | None = None
    points_awarded: int = 0
    total_clarity_points: int
    streak_days: int
