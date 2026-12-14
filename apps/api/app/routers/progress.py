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
    DailyXpPoint,
    GuestSyncPayload,
    GuestSyncResponse,
    PillarStat,
    StageNode,
    StatsResponse,
    TimelineResponse,
)

router = APIRouter(prefix="/progress", tags=["progress"])

WEEKLY_FREE_LIMIT = 2
GAIN_PER_STAGE_PCT = 8

STAGE_CATALOG = [
    {
        "stage_number": 1,
        "title": "Signal: Stroop Interference",
        "subtitle": "Resist autopilot: identify the ink colour, not the word.",
        "pillar": "focus",
        "duration_label": "1 min",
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

    completed_numbers = {num for num, sc in best_by_stage.items() if sc > 0}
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
                best_score=best_by_stage.get(num) if num in completed_numbers else None,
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

    if payload.score <= 0:
        points_earned = 0
    else:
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
    completed_numbers = {num for num, sc in best_by_stage.items() if sc > 0}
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


@router.post("/sync-guest", response_model=GuestSyncResponse)
async def sync_guest_signal(
    payload: GuestSyncPayload,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> GuestSyncResponse:
    if payload.rounds_correct > payload.rounds_total:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="rounds_correct cannot exceed rounds_total",
        )

    if payload.duration_ms < payload.rounds_total * 250:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="duration_ms is implausibly short for completed rounds",
        )

    if payload.rounds_correct <= 0:
        return GuestSyncResponse(
            synced=True,
            applied=False,
            reason="not_passed",
            stage_number=1,
            score=0,
            points_awarded=0,
            total_clarity_points=current_user.clarity_points,
            streak_days=current_user.streak_days,
        )

    existing_res = await db.execute(
        select(StageAttempt.id)
        .where(
            StageAttempt.user_id == current_user.id,
            StageAttempt.stage_number == 1,
        )
        .limit(1)
    )
    if existing_res.scalar_one_or_none() is not None:
        return GuestSyncResponse(
            synced=True,
            applied=False,
            reason="already_completed",
            stage_number=1,
            score=None,
            points_awarded=0,
            total_clarity_points=current_user.clarity_points,
            streak_days=current_user.streak_days,
        )

    score = round((payload.rounds_correct / payload.rounds_total) * 100)
    stage1_xp = STAGE_CATALOG[0]["xp_reward"]
    points_earned = max(40, round(stage1_xp * (0.5 + 0.5 * (score / 100))))

    attempt = StageAttempt(
        user_id=current_user.id,
        stage_number=1,
        score=score,
        points_earned=points_earned,
    )
    db.add(attempt)

    current_user.clarity_points += points_earned
    if current_user.streak_days == 0:
        current_user.streak_days = 1

    await db.commit()
    await db.refresh(current_user)

    return GuestSyncResponse(
        synced=True,
        applied=True,
        reason="imported",
        stage_number=1,
        score=score,
        points_awarded=points_earned,
        total_clarity_points=current_user.clarity_points,
        streak_days=current_user.streak_days,
    )


@router.get("/stats", response_model=StatsResponse)
async def get_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StatsResponse:
    profile_res = await db.execute(
        select(DiagnosticProfile).where(DiagnosticProfile.user_id == current_user.id)
    )
    profile = profile_res.scalar_one_or_none()
    baseline = profile.baseline_score if profile else 42

    attempts_res = await db.execute(
        select(StageAttempt).where(StageAttempt.user_id == current_user.id)
    )
    attempts = list(attempts_res.scalars().all())

    xp_by_day: dict[str, int] = {}
    best_by_stage: dict[int, int] = {}
    unique_dates = set()

    for attempt in attempts:
        day_str = attempt.completed_at.astimezone(timezone.utc).date().isoformat()
        unique_dates.add(day_str)
        xp_by_day[day_str] = xp_by_day.get(day_str, 0) + attempt.points_earned
        prev = best_by_stage.get(attempt.stage_number, -1)
        if attempt.score > prev:
            best_by_stage[attempt.stage_number] = attempt.score

    sorted_dates = sorted(unique_dates)

    # Compute current & longest streak from check-in dates
    longest_streak = 0
    running = 0
    prev_date = None
    for d_str in sorted_dates:
        d = datetime.fromisoformat(d_str).date()
        if prev_date is not None and (d - prev_date).days == 1:
            running += 1
        else:
            running = 1
        longest_streak = max(longest_streak, running)
        prev_date = d

    today = datetime.now(timezone.utc).date()
    current_streak = 0
    cursor = today
    if cursor.isoformat() not in unique_dates:
        cursor = today - timedelta(days=1)
    while cursor.isoformat() in unique_dates:
        current_streak += 1
        cursor -= timedelta(days=1)
    current_streak = max(current_streak, current_user.streak_days if unique_dates else 0)
    longest_streak = max(longest_streak, current_streak)

    # Last 7 days XP series
    day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    weekly_xp: list[DailyXpPoint] = []
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        d_str = d.isoformat()
        weekly_xp.append(
            DailyXpPoint(
                date=d_str,
                day_label=day_names[d.weekday()],
                xp=xp_by_day.get(d_str, 0),
            )
        )

    # Pillar breakdown
    stage_pillar_map = {s["stage_number"]: s["pillar"] for s in STAGE_CATALOG}
    pillar_scores_map: dict[str, list[int]] = {"focus": [], "logic": [], "synthesis": []}
    for stage_num, score in best_by_stage.items():
        p = stage_pillar_map.get(stage_num)
        if p:
            pillar_scores_map[p].append(score)

    pillar_labels = {
        "focus": "Focus & Signal",
        "logic": "Structured Logic",
        "synthesis": "Creative Synthesis",
    }
    pillar_stats = [
        PillarStat(
            pillar=p,
            label=pillar_labels[p],
            score=(
                round(sum(scores) / len(scores))
                if scores
                else max(25, baseline - 5)
            ),
        )
        for p, scores in pillar_scores_map.items()
    ]

    completed_positive = {num for num, sc in best_by_stage.items() if sc > 0}
    gain_pct = len(completed_positive) * GAIN_PER_STAGE_PCT
    clarity_score = min(99, baseline + gain_pct)
    member_since = current_user.created_at.strftime("%b %Y")

    return StatsResponse(
        email=current_user.email,
        member_since=member_since,
        is_lifetime_pro=current_user.is_lifetime_pro,
        clarity_score=clarity_score,
        total_xp=current_user.clarity_points,
        total_workouts=len(attempts),
        current_streak=current_streak,
        longest_streak=longest_streak,
        checkin_dates=sorted_dates,
        weekly_xp=weekly_xp,
        pillar_stats=pillar_stats,
    )
