import uuid
from typing import Literal

from pydantic import BaseModel, Field


class StageNode(BaseModel):
    stage_number: int
    title: str
    subtitle: str
    pillar: str
    duration_label: str
    xp_reward: int
    requires_pro: bool
    status: str  # "completed" | "current" | "locked" | "pro_locked"
    best_score: int | None = None


class TimelineResponse(BaseModel):
    clarity_points: int
    streak_days: int
    is_lifetime_pro: bool
    baseline_score: int
    clarity_score: int
    mental_power_gain_pct: int
    completed_stages_count: int
    weekly_free_used: int
    weekly_free_limit: int
    should_show_paywall: bool
    stages: list[StageNode]


class CompleteStagePayload(BaseModel):
    score: int = Field(default=85, ge=0, le=100)


class CompleteStageResponse(BaseModel):
    stage_number: int
    score: int
    points_earned: int
    total_clarity_points: int
    streak_days: int
    clarity_score: int
    mental_power_gain_pct: int
    should_show_paywall: bool


class DailyXpPoint(BaseModel):
    date: str  # YYYY-MM-DD
    day_label: str  # Mon, Tue, ...
    xp: int


class PillarStat(BaseModel):
    pillar: str
    label: str
    score: int  # 0-100


class StatsResponse(BaseModel):
    email: str
    member_since: str
    is_lifetime_pro: bool
    clarity_score: int
    total_xp: int
    total_workouts: int
    current_streak: int
    longest_streak: int
    checkin_dates: list[str]
    weekly_xp: list[DailyXpPoint]
    pillar_stats: list[PillarStat]


class GuestSyncPayload(BaseModel):
    attempt_id: uuid.UUID
    exercise_id: Literal["signal"] = "signal"
    exercise_version: int = Field(default=1, ge=1, le=10)
    rounds_total: int = Field(ge=6, le=8)
    rounds_correct: int = Field(ge=0, le=8)
    duration_ms: int = Field(ge=1500, le=600000)


class GuestSyncResponse(BaseModel):
    synced: bool
    applied: bool
    reason: str
    stage_number: int = 1
    score: int | None = None
    points_awarded: int = 0
    total_clarity_points: int
    streak_days: int
