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
