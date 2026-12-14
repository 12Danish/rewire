from dataclasses import dataclass
from datetime import datetime, timezone
import uuid

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tables import UserAchievement
from app.services.cognitive_catalog import ACHIEVEMENT_SEED, AchievementSeedSpec


@dataclass(frozen=True)
class AchievementEvalContext:
    workouts_completed: int
    chapter1_completed: bool
    unique_exercises_completed: int
    max_star_unique_exercises: int
    longest_streak_days: int
    total_xp: int
    all_six_min_proficiency: int


@dataclass(frozen=True)
class AchievementEvalResult:
    spec: AchievementSeedSpec
    progress_value: int
    qualified: bool


def evaluate_achievements(ctx: AchievementEvalContext) -> list[AchievementEvalResult]:
    results: list[AchievementEvalResult] = []

    for spec in ACHIEVEMENT_SEED:
        if spec.condition_type == "workouts_completed":
            val = ctx.workouts_completed
        elif spec.condition_type == "chapter_completed":
            val = 1 if ctx.chapter1_completed else 0
        elif spec.condition_type == "max_star_unique_exercises":
            val = ctx.max_star_unique_exercises
        elif spec.condition_type == "streak_days":
            val = ctx.longest_streak_days
        elif spec.condition_type == "unique_exercises_completed":
            val = ctx.unique_exercises_completed
        elif spec.condition_type == "all_dimensions_min_proficiency":
            val = ctx.all_six_min_proficiency
        elif spec.condition_type == "total_xp":
            val = ctx.total_xp
        else:
            val = 0

        results.append(
            AchievementEvalResult(
                spec=spec,
                progress_value=max(0, val),
                qualified=val >= spec.threshold,
            )
        )

    return results


async def sync_user_achievements(
    db: AsyncSession,
    user_id: uuid.UUID,
    ctx: AchievementEvalContext,
    unlock_source: str = "live",
    now: datetime | None = None,
) -> tuple[list[AchievementSeedSpec], dict[str, UserAchievement]]:
    eval_results = evaluate_achievements(ctx)
    existing_res = await db.execute(
        select(UserAchievement).where(UserAchievement.user_id == user_id)
    )
    existing_map: dict[str, UserAchievement] = {
        row.achievement_id: row for row in existing_res.scalars().all()
    }

    ts = now if now is not None else datetime.now(timezone.utc)
    newly_unlocked: list[AchievementSeedSpec] = []

    for item in eval_results:
        if item.spec.id in existing_map or not item.qualified:
            continue

        # Backfilled achievements are marked already celebrated so users aren't spammed
        celebrated = ts if unlock_source == "backfilled" else None
        new_row = UserAchievement(
            user_id=user_id,
            achievement_id=item.spec.id,
            unlocked_at=ts,
            progress_value=item.progress_value,
            unlock_source=unlock_source,
            celebrated_at=celebrated,
        )
        db.add(new_row)
        existing_map[item.spec.id] = new_row
        newly_unlocked.append(item.spec)

    return newly_unlocked, existing_map
