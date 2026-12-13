from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.tables import DiagnosticProfile, StageAttempt, User
from app.schemas.progress import (
    CompleteStagePayload,
    CompleteStageResponse,
    StageNode,
    TimelineResponse,
)

router = APIRouter(prefix="/progress", tags=["progress"])

WEEKLY_FREE_LIMIT = 2
GAIN_PER_STAGE_PCT = 8

STAGE_CATALOG = [
    {
        "stage_number": 1,
        "title": "Spot the Hollow Reasoning",
        "subtitle": "Catch fluent, AI-style arguments that sound smart but collapse under scrutiny.",
        "pillar": "focus",
        "duration_label": "2 min",
        "xp_reward": 120,
        "requires_pro": False,
    },
    {
        "stage_number": 2,
        "title": "Constraint Deduction Matrix",
        "subtitle": "Chain multi-step clues together without reaching for a prompt.",
        "pillar": "logic",
        "duration_label": "3 min",
        "xp_reward": 180,
        "requires_pro": False,
    },
    {
        "stage_number": 3,
        "title": "First-Principles Reframe",
        "subtitle": "Weigh real-world trade-offs and synthesize an original decision.",
        "pillar": "synthesis",
        "duration_label": "4 min",
        "xp_reward": 250,
        "requires_pro": False,
    },
    {
        "stage_number": 4,
        "title": "Adversarial Steelmanning",
        "subtitle": "Stress-test your own strongest belief from an opposing perspective.",
        "pillar": "focus",
        "duration_label": "4 min",
        "xp_reward": 300,
        "requires_pro": True,
    },
    {
        "stage_number": 5,
        "title": "Second-Order Consequence Map",
        "subtitle": "Trace ripple effects two moves ahead before committing.",
        "pillar": "logic",
        "duration_label": "5 min",
        "xp_reward": 350,
        "requires_pro": True,
    },
]


async def _load_progress_context(
    db: AsyncSession, user: User
) -> tuple[int, dict[int, int], int]:
    profile_res = await db.execute(
        select(DiagnosticProfile).where(DiagnosticProfile.user_id == user.id)
    )
    profile = profile_res.scalar_one_or_none()
    baseline = profile.baseline_score if profile else 42

    attempts_res = await db.execute(
        select(StageAttempt).where(StageAttempt.user_id == user.id)
    )
    attempts = list(attempts_res.scalars().all())

    best_by_stage: dict[int, int] = {}
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    weekly_free_used = 0

    for attempt in attempts:
        prev = best_by_stage.get(attempt.stage_number, -1)
        if attempt.score > prev:
            best_by_stage[attempt.stage_number] = attempt.score
        if attempt.completed_at >= week_ago:
            weekly_free_used += 1

    return baseline, best_by_stage, weekly_free_used


@router.get("/timeline", response_model=TimelineResponse)
async def get_timeline(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TimelineResponse:
    baseline, best_by_stage, weekly_free_used = await _load_progress_context(
        db, current_user
    )

    completed_numbers = set(best_by_stage.keys())
    highest_completed = max(completed_numbers, default=0)

    stages: list[StageNode] = []
    for meta in STAGE_CATALOG:
        num = meta["stage_number"]
        requires_pro = meta["requires_pro"]

        if num in completed_numbers:
            node_status = "completed"
        elif requires_pro and not current_user.is_lifetime_pro:
            node_status = "pro_locked"
        elif num == highest_completed + 1:
            node_status = "current"
        else:
            node_status = "locked"

        stages.append(
            StageNode(
                stage_number=num,
                title=meta["title"],
                subtitle=meta["subtitle"],
                pillar=meta["pillar"],
                duration_label=meta["duration_label"],
                xp_reward=meta["xp_reward"],
                requires_pro=requires_pro,
                status=node_status,
                best_score=best_by_stage.get(num),
            )
        )

    completed_count = len(completed_numbers)
    gain_pct = completed_count * GAIN_PER_STAGE_PCT
    clarity_score = min(99, baseline + gain_pct)
    should_show_paywall = (
        not current_user.is_lifetime_pro and {1, 2, 3}.issubset(completed_numbers)
    )

    return TimelineResponse(
        clarity_points=current_user.clarity_points,
        streak_days=current_user.streak_days,
        is_lifetime_pro=current_user.is_lifetime_pro,
        baseline_score=baseline,
        clarity_score=clarity_score,
        mental_power_gain_pct=gain_pct,
        completed_stages_count=completed_count,
        weekly_free_used=min(weekly_free_used, WEEKLY_FREE_LIMIT),
        weekly_free_limit=WEEKLY_FREE_LIMIT,
        should_show_paywall=should_show_paywall,
        stages=stages,
    )


@router.post("/stages/{stage_number}/complete", response_model=CompleteStageResponse)
async def complete_stage(
    stage_number: int,
    payload: CompleteStagePayload,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CompleteStageResponse:
    stage_meta = next(
        (s for s in STAGE_CATALOG if s["stage_number"] == stage_number), None
    )
    if stage_meta is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stage not found",
        )

    if stage_meta["requires_pro"] and not current_user.is_lifetime_pro:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Unlock Lifetime Pro to access Stages 4 and beyond.",
        )

    base_xp = stage_meta["xp_reward"]
    points_earned = max(40, round(base_xp * (0.5 + 0.5 * (payload.score / 100))))

    attempt = StageAttempt(
        user_id=current_user.id,
        stage_number=stage_number,
        score=payload.score,
        points_earned=points_earned,
    )
    db.add(attempt)

    current_user.clarity_points += points_earned
    if current_user.streak_days == 0:
        current_user.streak_days = 1

    await db.commit()
    await db.refresh(current_user)

    baseline, best_by_stage, _ = await _load_progress_context(db, current_user)
    completed_numbers = set(best_by_stage.keys())
    gain_pct = len(completed_numbers) * GAIN_PER_STAGE_PCT
    clarity_score = min(99, baseline + gain_pct)
    should_show_paywall = (
        not current_user.is_lifetime_pro and {1, 2, 3}.issubset(completed_numbers)
    )

    return CompleteStageResponse(
        stage_number=stage_number,
        score=payload.score,
        points_earned=points_earned,
        total_clarity_points=current_user.clarity_points,
        streak_days=current_user.streak_days,
        clarity_score=clarity_score,
        mental_power_gain_pct=gain_pct,
        should_show_paywall=should_show_paywall,
    )
