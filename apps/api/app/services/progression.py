from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import uuid

from sqlalchemy import delete, desc, select, update
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tables import (
    AchievementDefinition,
    CognitivePointLedger,
    CognitiveSnapshot,
    ExerciseMetadata,
    StageAttempt,
    User,
    UserExerciseBest,
)
from app.services.achievements import (
    AchievementEvalContext,
    sync_user_achievements,
)
from app.services.cognitive_catalog import (
    ACHIEVEMENT_SEED,
    AchievementSeedSpec,
    COGNITIVE_DIMENSIONS,
    DIMENSION_META,
    EXERCISE_BY_ID,
    EXERCISE_BY_STAGE,
    EXERCISE_METADATA_SEED,
    ExerciseMetaSpec,
    LEGACY_EXERCISE_ID_ALIASES,
    SCORING_VERSION,
)
from app.services.scoring import (
    BestPerfInput,
    ProficiencyProfile,
    compute_incremental_delta,
    compute_proficiency_profile,
    compute_training_points,
    score_to_stars,
)
from app.services.streaks import compute_streaks, resolve_timezone

STAGE_CATALOG = [
    {
        "stage_number": 1,
        "exercise_id": "circuit_001",
        "title": "circuit.",
        "subtitle": "Every connection counts. Rotate tiles to power the bulb.",
        "pillar": "focus",
        "duration_label": "1 min",
        "xp_reward": 120,
        "requires_pro": False,
    },
    {
        "stage_number": 2,
        "exercise_id": "deduction_001",
        "title": "Constraint Deduction Matrix",
        "subtitle": "Chain multi-step clues together without reaching for a prompt.",
        "pillar": "logic",
        "duration_label": "3 min",
        "xp_reward": 180,
        "requires_pro": False,
    },
    {
        "stage_number": 3,
        "exercise_id": "first_principles_001",
        "title": "First-Principles Reframe",
        "subtitle": "Weigh real-world trade-offs and synthesize an original decision.",
        "pillar": "synthesis",
        "duration_label": "4 min",
        "xp_reward": 250,
        "requires_pro": False,
    },
    {
        "stage_number": 4,
        "exercise_id": "steelman_001",
        "title": "Adversarial Steelmanning",
        "subtitle": "Stress-test your own strongest belief from an opposing perspective.",
        "pillar": "focus",
        "duration_label": "4 min",
        "xp_reward": 300,
        "requires_pro": True,
    },
    {
        "stage_number": 5,
        "exercise_id": "consequences_001",
        "title": "Second-Order Consequence Map",
        "subtitle": "Trace ripple effects two moves ahead before committing.",
        "pillar": "logic",
        "duration_label": "5 min",
        "xp_reward": 350,
        "requires_pro": True,
    },
]

_SEEDED_ONCE = False


async def seed_reference_tables(db: AsyncSession, force: bool = False) -> None:
    global _SEEDED_ONCE
    if _SEEDED_ONCE and not force:
        return

    now = datetime.now(timezone.utc)

    # Atomically migrate any legacy exercise_id (e.g., signal_001 -> circuit_001)
    # while respecting the FK from user_exercise_best and cognitive_point_ledger.
    parked_legacy: list[tuple[str, str]] = []
    for offset, (legacy_id, canonical_id) in enumerate(
        LEGACY_EXERCISE_ID_ALIASES.items(), start=1
    ):
        legacy_row = (
            await db.execute(
                select(ExerciseMetadata).where(
                    ExerciseMetadata.exercise_id == legacy_id
                )
            )
        ).scalar_one_or_none()
        if legacy_row is not None:
            legacy_row.stage_number = -offset
            parked_legacy.append((legacy_id, canonical_id))
    if parked_legacy:
        await db.flush()

    for spec in EXERCISE_METADATA_SEED:
        stmt = (
            pg_insert(ExerciseMetadata)
            .values(
                exercise_id=spec.exercise_id,
                chapter_id=spec.chapter_id,
                stage_number=spec.stage_number,
                difficulty=spec.difficulty,
                max_stars=spec.max_stars,
                base_cognitive_points=spec.base_cognitive_points,
                cognitive_weights=spec.cognitive_weights,
                metadata_version=spec.metadata_version,
                scoring_version=spec.scoring_version,
                updated_at=now,
            )
            .on_conflict_do_update(
                index_elements=[ExerciseMetadata.exercise_id],
                set_={
                    "chapter_id": spec.chapter_id,
                    "stage_number": spec.stage_number,
                    "difficulty": spec.difficulty,
                    "max_stars": spec.max_stars,
                    "base_cognitive_points": spec.base_cognitive_points,
                    "cognitive_weights": spec.cognitive_weights,
                    "metadata_version": spec.metadata_version,
                    "scoring_version": spec.scoring_version,
                    "updated_at": now,
                },
            )
        )
        await db.execute(stmt)

    for legacy_id, canonical_id in parked_legacy:
        await db.execute(
            update(UserExerciseBest)
            .where(UserExerciseBest.exercise_id == legacy_id)
            .values(exercise_id=canonical_id)
        )
        await db.execute(
            update(CognitivePointLedger)
            .where(CognitivePointLedger.exercise_id == legacy_id)
            .values(exercise_id=canonical_id)
        )
        await db.execute(
            update(StageAttempt)
            .where(StageAttempt.exercise_id == legacy_id)
            .values(exercise_id=canonical_id)
        )
        await db.execute(
            delete(ExerciseMetadata).where(ExerciseMetadata.exercise_id == legacy_id)
        )

    for ach in ACHIEVEMENT_SEED:
        stmt = (
            pg_insert(AchievementDefinition)
            .values(
                id=ach.id,
                name=ach.name,
                description=ach.description,
                condition_type=ach.condition_type,
                threshold=ach.threshold,
                icon_key=ach.icon_key,
                display_order=ach.display_order,
                version=ach.version,
            )
            .on_conflict_do_update(
                index_elements=[AchievementDefinition.id],
                set_={
                    "name": ach.name,
                    "description": ach.description,
                    "condition_type": ach.condition_type,
                    "threshold": ach.threshold,
                    "icon_key": ach.icon_key,
                    "display_order": ach.display_order,
                    "version": ach.version,
                },
            )
        )
        await db.execute(stmt)

    await db.commit()
    _SEEDED_ONCE = True


def get_previous_week_boundary(
    tz_name: str | None,
    now: datetime | None = None,
) -> tuple[str, datetime]:
    tz = resolve_timezone(tz_name)
    ref_now = now if now is not None else datetime.now(timezone.utc)
    if ref_now.tzinfo is None:
        ref_now = ref_now.replace(tzinfo=timezone.utc)

    local_now = ref_now.astimezone(tz)
    local_today = local_now.date()
    current_monday = local_today - timedelta(days=local_today.weekday())
    current_week_start_local = datetime(
        current_monday.year,
        current_monday.month,
        current_monday.day,
        0,
        0,
        0,
        tzinfo=tz,
    )
    prev_week_end_local = current_week_start_local - timedelta(microseconds=1)
    prev_iso = (current_monday - timedelta(days=1)).isocalendar()
    period_key = f"{prev_iso.year}-W{prev_iso.week:02d}"
    return period_key, prev_week_end_local.astimezone(timezone.utc)


def compute_as_of_profile(
    attempts: list[StageAttempt],
    cutoff_utc: datetime,
    metadata_by_id: dict[str, ExerciseMetaSpec] | None = None,
) -> tuple[ProficiencyProfile, dict[str, float]]:
    meta_map = metadata_by_id if metadata_by_id is not None else EXERCISE_BY_ID
    best_by_ex: dict[str, BestPerfInput] = {}
    training_by_dim: dict[str, float] = {d: 0.0 for d in COGNITIVE_DIMENSIONS}
    best_tp_by_ex: dict[str, float] = {}

    for att in attempts:
        ts = att.completed_at
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)
        if ts > cutoff_utc:
            continue
        if att.score <= 0:
            continue

        ex_meta = (
            meta_map.get(att.exercise_id)
            if att.exercise_id
            else EXERCISE_BY_STAGE.get(att.stage_number)
        )
        if ex_meta is None:
            continue

        max_stars = att.max_stars or ex_meta.max_stars
        stars = (
            att.earned_stars
            if att.earned_stars is not None
            else score_to_stars(att.score, max_stars)
        )
        if stars <= 0:
            continue

        diff = att.difficulty or ex_meta.difficulty
        prev = best_by_ex.get(ex_meta.exercise_id)
        if prev is None or (stars / max_stars) > (
            prev.best_stars / (prev.max_stars or ex_meta.max_stars)
        ):
            best_by_ex[ex_meta.exercise_id] = BestPerfInput(
                exercise_id=ex_meta.exercise_id,
                best_stars=stars,
                max_stars=max_stars,
                difficulty=diff,
            )

        tp_total, tp_dims = compute_training_points(
            ex_meta.base_cognitive_points,
            stars,
            max_stars,
            diff,
            ex_meta.cognitive_weights,
        )
        prev_tp = best_tp_by_ex.get(ex_meta.exercise_id, 0.0)
        if tp_total > prev_tp:
            delta_ratio = (tp_total - prev_tp) / tp_total if tp_total > 0 else 0.0
            for d, val in tp_dims.items():
                training_by_dim[d] += val * delta_ratio
            best_tp_by_ex[ex_meta.exercise_id] = tp_total

    profile = compute_proficiency_profile(list(best_by_ex.values()), meta_map)
    return profile, {d: round(v, 2) for d, v in training_by_dim.items()}


async def ensure_previous_week_snapshot(
    db: AsyncSession,
    user: User,
    attempts: list[StageAttempt],
    tz_name: str | None,
    now: datetime | None = None,
    refresh_existing: bool = False,
) -> CognitiveSnapshot | None:
    period_key, cutoff_utc = get_previous_week_boundary(tz_name, now)

    existing_res = await db.execute(
        select(CognitiveSnapshot).where(
            CognitiveSnapshot.user_id == user.id,
            CognitiveSnapshot.snapshot_type == "weekly",
            CognitiveSnapshot.period_key == period_key,
            CognitiveSnapshot.scoring_version == SCORING_VERSION,
        )
    )
    existing = existing_res.scalar_one_or_none()
    if existing is not None and not refresh_existing:
        return existing

    # Check whether user has any passing attempt on or before cutoff_utc
    has_prior_attempts = any(
        (
            a.completed_at.replace(tzinfo=timezone.utc)
            if a.completed_at.tzinfo is None
            else a.completed_at
        )
        <= cutoff_utc
        and a.score > 0
        for a in attempts
    )
    if not has_prior_attempts:
        # Return most recent earlier weekly snapshot if inactive user skipped weeks
        earlier_res = await db.execute(
            select(CognitiveSnapshot)
            .where(
                CognitiveSnapshot.user_id == user.id,
                CognitiveSnapshot.snapshot_type == "weekly",
                CognitiveSnapshot.scoring_version == SCORING_VERSION,
            )
            .order_by(desc(CognitiveSnapshot.snapshot_at))
            .limit(1)
        )
        return earlier_res.scalar_one_or_none()

    profile, tp_by_dim = compute_as_of_profile(attempts, cutoff_utc)
    if existing is not None:
        existing.scores = profile.scores_map
        existing.training_points = tp_by_dim
        existing.assessment_coverage = profile.coverage_map
        existing.snapshot_at = cutoff_utc
        await db.flush()
        return existing

    snap = CognitiveSnapshot(
        user_id=user.id,
        snapshot_type="weekly",
        period_key=period_key,
        snapshot_at=cutoff_utc,
        scoring_version=SCORING_VERSION,
        scores=profile.scores_map,
        training_points=tp_by_dim,
        assessment_coverage=profile.coverage_map,
        source="reconstructed",
    )
    db.add(snap)
    await db.flush()
    return snap


async def _load_training_points_totals(
    db: AsyncSession, user_id: uuid.UUID
) -> dict[str, float]:
    totals: dict[str, float] = {d: 0.0 for d in COGNITIVE_DIMENSIONS}
    res = await db.execute(
        select(CognitivePointLedger).where(
            CognitivePointLedger.user_id == user_id,
            CognitivePointLedger.scoring_version == SCORING_VERSION,
        )
    )
    for row in res.scalars().all():
        if row.dimension in totals:
            totals[row.dimension] += float(row.points_delta)
    return {d: round(v, 2) for d, v in totals.items()}


async def upsert_current_snapshot(
    db: AsyncSession,
    user: User,
    profile: ProficiencyProfile,
    training_points: dict[str, float],
    now: datetime,
) -> CognitiveSnapshot:
    existing_res = await db.execute(
        select(CognitiveSnapshot).where(
            CognitiveSnapshot.user_id == user.id,
            CognitiveSnapshot.snapshot_type == "current",
            CognitiveSnapshot.period_key == "current",
            CognitiveSnapshot.scoring_version == SCORING_VERSION,
        )
    )
    existing = existing_res.scalar_one_or_none()
    if existing is not None:
        existing.scores = profile.scores_map
        existing.training_points = training_points
        existing.assessment_coverage = profile.coverage_map
        existing.snapshot_at = now
        existing.updated_at = now
        return existing

    snap = CognitiveSnapshot(
        user_id=user.id,
        snapshot_type="current",
        period_key="current",
        snapshot_at=now,
        scoring_version=SCORING_VERSION,
        scores=profile.scores_map,
        training_points=training_points,
        assessment_coverage=profile.coverage_map,
        source="computed",
        created_at=now,
        updated_at=now,
    )
    db.add(snap)
    await db.flush()
    return snap


async def maybe_create_or_update_baseline(
    db: AsyncSession,
    user: User,
    best_rows: list[UserExerciseBest],
    profile: ProficiencyProfile,
    training_points: dict[str, float],
    now: datetime,
    source: str = "computed",
) -> CognitiveSnapshot | None:
    existing_res = await db.execute(
        select(CognitiveSnapshot).where(
            CognitiveSnapshot.user_id == user.id,
            CognitiveSnapshot.snapshot_type == "baseline",
            CognitiveSnapshot.period_key == "baseline",
            CognitiveSnapshot.scoring_version == SCORING_VERSION,
        )
    )
    existing = existing_res.scalar_one_or_none()

    if existing is None:
        if profile.assessed_count == 0:
            return None
        snap = CognitiveSnapshot(
            user_id=user.id,
            snapshot_type="baseline",
            period_key="baseline",
            snapshot_at=now,
            scoring_version=SCORING_VERSION,
            scores=dict(profile.scores_map),
            training_points=dict(training_points),
            assessment_coverage=dict(profile.coverage_map),
            source=source,
            created_at=now,
            updated_at=now,
        )
        db.add(snap)
        await db.flush()
        return snap

    # Preserve already established baseline dimensions immutably; fill only nulls if newly assessed
    updated_scores = dict(existing.scores)
    updated_cov = dict(existing.assessment_coverage)
    updated_tp = dict(existing.training_points)
    changed = False
    for dim in COGNITIVE_DIMENSIONS:
        if updated_scores.get(dim) is None and profile.scores_map.get(dim) is not None:
            updated_scores[dim] = profile.scores_map[dim]
            updated_cov[dim] = profile.coverage_map[dim]
            updated_tp[dim] = training_points.get(dim, 0.0)
            changed = True

    if changed:
        existing.scores = updated_scores
        existing.assessment_coverage = updated_cov
        existing.training_points = updated_tp
        existing.updated_at = now
    return existing


@dataclass(frozen=True)
class SkillContributionItem:
    dimension: str
    name: str
    points: int


@dataclass(frozen=True)
class StageCompletionOutcome:
    stage_number: int
    score: int
    earned_stars: int
    max_stars: int
    points_earned: int
    cognitive_points_earned: int
    skill_contributions: list[SkillContributionItem]
    is_replay_without_gain: bool
    newly_unlocked_achievements: list[AchievementSeedSpec]
    total_clarity_points: int
    streak_days: int
    clarity_score: int
    mental_power_gain_pct: int
    should_show_paywall: bool
    already_processed: bool = False


async def record_stage_completion(
    db: AsyncSession,
    user: User,
    stage_number: int,
    score: int,
    idempotency_key: str | None = None,
    tz_name: str | None = None,
) -> StageCompletionOutcome:
    await seed_reference_tables(db)

    ex_meta = EXERCISE_BY_STAGE.get(stage_number)
    if ex_meta is None:
        raise ValueError(f"Unknown stage_number {stage_number}")

    effective_tz = tz_name or user.timezone_name or "UTC"
    if tz_name and tz_name != user.timezone_name:
        user.timezone_name = tz_name[:64]

    # Idempotent replay guard using (user_id, idempotency_key)
    if idempotency_key:
        dup_res = await db.execute(
            select(StageAttempt).where(
                StageAttempt.user_id == user.id,
                StageAttempt.idempotency_key == idempotency_key,
            )
        )
        dup_attempt = dup_res.scalar_one_or_none()
        if dup_attempt is not None:
            if dup_attempt.stage_number != stage_number or dup_attempt.score != score:
                raise ValueError("idempotency_conflict")
            best_res = await db.execute(
                select(UserExerciseBest).where(UserExerciseBest.user_id == user.id)
            )
            best_rows = list(best_res.scalars().all())
            completed_nums = {r.stage_number for r in best_rows if r.best_stars > 0}
            gain_pct = len(completed_nums) * 8
            return StageCompletionOutcome(
                stage_number=stage_number,
                score=dup_attempt.score,
                earned_stars=dup_attempt.earned_stars or 0,
                max_stars=dup_attempt.max_stars,
                points_earned=dup_attempt.points_earned,
                cognitive_points_earned=round(dup_attempt.cognitive_points_awarded),
                skill_contributions=[],
                is_replay_without_gain=dup_attempt.cognitive_points_awarded <= 0,
                newly_unlocked_achievements=[],
                total_clarity_points=user.clarity_points,
                streak_days=user.streak_days,
                clarity_score=min(99, 42 + gain_pct),
                mental_power_gain_pct=gain_pct,
                should_show_paywall=(
                    not user.is_lifetime_pro and {1, 2, 3}.issubset(completed_nums)
                ),
                already_processed=True,
            )

    now = datetime.now(timezone.utc)
    earned_stars = score_to_stars(score, ex_meta.max_stars)

    # Zero-star / non-passing outcome: 0 XP, 0 cognitive points, 0 attempt recorded
    if score <= 0 or earned_stars <= 0:
        best_res = await db.execute(
            select(UserExerciseBest).where(UserExerciseBest.user_id == user.id)
        )
        best_rows = list(best_res.scalars().all())
        completed_nums = {r.stage_number for r in best_rows if r.best_stars > 0}
        gain_pct = len(completed_nums) * 8
        return StageCompletionOutcome(
            stage_number=stage_number,
            score=score,
            earned_stars=0,
            max_stars=ex_meta.max_stars,
            points_earned=0,
            cognitive_points_earned=0,
            skill_contributions=[],
            is_replay_without_gain=False,
            newly_unlocked_achievements=[],
            total_clarity_points=user.clarity_points,
            streak_days=user.streak_days,
            clarity_score=min(99, 42 + gain_pct),
            mental_power_gain_pct=gain_pct,
            should_show_paywall=(
                not user.is_lifetime_pro and {1, 2, 3}.issubset(completed_nums)
            ),
        )

    # XP award preserving existing progression formula
    stage_info = next(s for s in STAGE_CATALOG if s["stage_number"] == stage_number)
    base_xp = int(stage_info["xp_reward"])
    xp_earned = max(40, round(base_xp * (0.5 + 0.5 * (score / 100))))

    # Cognitive training points & incremental delta vs prior best
    candidate_tp_total, _ = compute_training_points(
        ex_meta.base_cognitive_points,
        earned_stars,
        ex_meta.max_stars,
        ex_meta.difficulty,
        ex_meta.cognitive_weights,
    )

    best_ex_res = await db.execute(
        select(UserExerciseBest).where(
            UserExerciseBest.user_id == user.id,
            UserExerciseBest.stage_number == stage_number,
        )
    )
    best_ex = best_ex_res.scalar_one_or_none()
    if best_ex is not None and best_ex.exercise_id != ex_meta.exercise_id:
        best_ex.exercise_id = ex_meta.exercise_id
    prev_best_tp = best_ex.best_training_points if best_ex is not None else 0.0

    delta_tp_total, delta_tp_dims = compute_incremental_delta(
        prev_best_tp, candidate_tp_total, ex_meta.cognitive_weights
    )

    attempt = StageAttempt(
        user_id=user.id,
        stage_number=stage_number,
        exercise_id=ex_meta.exercise_id,
        score=score,
        earned_stars=earned_stars,
        max_stars=ex_meta.max_stars,
        difficulty=ex_meta.difficulty,
        metadata_version=ex_meta.metadata_version,
        scoring_version=ex_meta.scoring_version,
        points_earned=xp_earned,
        cognitive_points_awarded=round(delta_tp_total, 4),
        idempotency_key=idempotency_key,
        completion_status="completed",
        completed_at=now,
    )
    db.add(attempt)
    await db.flush()

    if best_ex is None:
        best_ex = UserExerciseBest(
            user_id=user.id,
            exercise_id=ex_meta.exercise_id,
            stage_number=stage_number,
            best_score=score,
            best_stars=earned_stars,
            max_stars=ex_meta.max_stars,
            best_training_points=round(candidate_tp_total, 4),
            difficulty=ex_meta.difficulty,
            metadata_version=ex_meta.metadata_version,
            scoring_version=ex_meta.scoring_version,
            first_completed_at=now,
            best_achieved_at=now,
            updated_at=now,
        )
        db.add(best_ex)
    else:
        if score > best_ex.best_score:
            best_ex.best_score = score
        if earned_stars > best_ex.best_stars or candidate_tp_total > best_ex.best_training_points:
            best_ex.best_stars = max(best_ex.best_stars, earned_stars)
            best_ex.best_training_points = max(
                best_ex.best_training_points, round(candidate_tp_total, 4)
            )
            best_ex.best_achieved_at = now
        best_ex.updated_at = now

    skill_contributions: list[SkillContributionItem] = []
    if delta_tp_total > 1e-6:
        for dim in COGNITIVE_DIMENSIONS:
            pts = delta_tp_dims.get(dim, 0.0)
            if pts > 1e-6:
                db.add(
                    CognitivePointLedger(
                        user_id=user.id,
                        attempt_id=attempt.id,
                        exercise_id=ex_meta.exercise_id,
                        dimension=dim,
                        points_delta=round(pts, 4),
                        scoring_version=SCORING_VERSION,
                        created_at=now,
                    )
                )
                rounded_pts = round(pts)
                if rounded_pts > 0:
                    skill_contributions.append(
                        SkillContributionItem(
                            dimension=dim,
                            name=DIMENSION_META[dim].name,
                            points=rounded_pts,
                        )
                    )

    skill_contributions.sort(key=lambda item: item.points, reverse=True)

    # Load all attempts & bests to recompute canonical streaks, profile & achievements
    attempts_res = await db.execute(
        select(StageAttempt).where(StageAttempt.user_id == user.id)
    )
    all_attempts = list(attempts_res.scalars().all())
    passing_attempts = [a for a in all_attempts if a.score > 0]

    streak_summary = compute_streaks(
        [(a.completed_at, a.points_earned) for a in passing_attempts],
        tz_name=effective_tz,
        now=now,
    )

    user.clarity_points += xp_earned
    user.streak_days = streak_summary.current_streak

    all_best_res = await db.execute(
        select(UserExerciseBest).where(UserExerciseBest.user_id == user.id)
    )
    all_best = list(all_best_res.scalars().all())
    profile = compute_proficiency_profile(
        [
            BestPerfInput(
                exercise_id=b.exercise_id,
                best_stars=b.best_stars,
                max_stars=b.max_stars,
                difficulty=b.difficulty,
            )
            for b in all_best
        ],
        EXERCISE_BY_ID,
    )

    tp_totals = await _load_training_points_totals(db, user.id)
    await ensure_previous_week_snapshot(db, user, passing_attempts, effective_tz, now)
    await upsert_current_snapshot(db, user, profile, tp_totals, now)
    await maybe_create_or_update_baseline(db, user, all_best, profile, tp_totals, now)

    completed_nums = {b.stage_number for b in all_best if b.best_stars > 0}
    chapter1_done = {1, 2, 3, 4, 5}.issubset(completed_nums)
    assessed_scores = [
        int(round(profile.scores_map[d]))
        for d in COGNITIVE_DIMENSIONS
        if profile.scores_map.get(d) is not None
    ]
    all_six_min = (
        min(assessed_scores) if len(assessed_scores) == len(COGNITIVE_DIMENSIONS) else 0
    )

    eval_ctx = AchievementEvalContext(
        workouts_completed=len(passing_attempts),
        chapter1_completed=chapter1_done,
        unique_exercises_completed=len([b for b in all_best if b.best_stars > 0]),
        max_star_unique_exercises=len(
            [b for b in all_best if b.best_stars >= b.max_stars]
        ),
        longest_streak_days=streak_summary.longest_streak,
        total_xp=user.clarity_points,
        all_six_min_proficiency=all_six_min,
    )
    newly_unlocked, _ = await sync_user_achievements(
        db, user.id, eval_ctx, unlock_source="live", now=now
    )

    await db.commit()
    await db.refresh(user)

    gain_pct = len(completed_nums) * 8
    return StageCompletionOutcome(
        stage_number=stage_number,
        score=score,
        earned_stars=earned_stars,
        max_stars=ex_meta.max_stars,
        points_earned=xp_earned,
        cognitive_points_earned=round(delta_tp_total),
        skill_contributions=skill_contributions,
        is_replay_without_gain=delta_tp_total <= 1e-6,
        newly_unlocked_achievements=newly_unlocked,
        total_clarity_points=user.clarity_points,
        streak_days=user.streak_days,
        clarity_score=min(99, 42 + gain_pct),
        mental_power_gain_pct=gain_pct,
        should_show_paywall=(
            not user.is_lifetime_pro and {1, 2, 3}.issubset(completed_nums)
        ),
    )


async def record_stage_skip(
    db: AsyncSession,
    user: User,
    stage_number: int,
    idempotency_key: str | None = None,
    tz_name: str | None = None,
) -> StageCompletionOutcome:
    """
    Records a skipped stage (0 XP, 0 stars, 0 cognitive points) so the next stage
    unlocks immediately while leaving the skipped stage replayable anytime.
    """
    await seed_reference_tables(db)
    ex_meta = EXERCISE_BY_STAGE.get(stage_number)
    if ex_meta is None:
        raise ValueError(f"Unknown stage_number {stage_number}")

    if tz_name and tz_name != user.timezone_name:
        user.timezone_name = tz_name[:64]

    already_recorded = False
    if idempotency_key:
        dup_res = await db.execute(
            select(StageAttempt.id).where(
                StageAttempt.user_id == user.id,
                StageAttempt.idempotency_key == idempotency_key,
            )
        )
        already_recorded = dup_res.scalar_one_or_none() is not None

    if not already_recorded:
        existing_stage_res = await db.execute(
            select(StageAttempt.id)
            .where(
                StageAttempt.user_id == user.id,
                StageAttempt.stage_number == stage_number,
            )
            .limit(1)
        )
        if existing_stage_res.scalar_one_or_none() is None:
            db.add(
                StageAttempt(
                    user_id=user.id,
                    stage_number=stage_number,
                    exercise_id=ex_meta.exercise_id,
                    score=0,
                    earned_stars=0,
                    max_stars=ex_meta.max_stars,
                    difficulty=ex_meta.difficulty,
                    metadata_version=ex_meta.metadata_version,
                    scoring_version=ex_meta.scoring_version,
                    points_earned=0,
                    cognitive_points_awarded=0.0,
                    idempotency_key=idempotency_key,
                    completion_status="skipped",
                    completed_at=datetime.now(timezone.utc),
                )
            )
            await db.commit()

    best_res = await db.execute(
        select(UserExerciseBest).where(UserExerciseBest.user_id == user.id)
    )
    best_rows = list(best_res.scalars().all())
    completed_nums = {r.stage_number for r in best_rows if r.best_stars > 0}
    gain_pct = len(completed_nums) * 8

    return StageCompletionOutcome(
        stage_number=stage_number,
        score=0,
        earned_stars=0,
        max_stars=ex_meta.max_stars,
        points_earned=0,
        cognitive_points_earned=0,
        skill_contributions=[],
        is_replay_without_gain=True,
        newly_unlocked_achievements=[],
        total_clarity_points=user.clarity_points,
        streak_days=user.streak_days,
        clarity_score=min(99, 42 + gain_pct),
        mental_power_gain_pct=gain_pct,
        should_show_paywall=(
            not user.is_lifetime_pro and {1, 2, 3}.issubset(completed_nums)
        ),
    )


async def backfill_existing_users(db: AsyncSession) -> dict[str, int]:
    """
    Safely & idempotently reconstructs Cognitive Progression 2.0 state for all
    existing accounts without modifying historical XP, Lifetime Pro, or attempts.
    """
    await seed_reference_tables(db, force=True)

    users_res = await db.execute(select(User))
    users = list(users_res.scalars().all())
    now = datetime.now(timezone.utc)
    users_processed = 0
    bests_created = 0
    achievements_backfilled = 0

    for user in users:
        attempts_res = await db.execute(
            select(StageAttempt)
            .where(StageAttempt.user_id == user.id)
            .order_by(StageAttempt.completed_at.asc())
        )
        attempts = list(attempts_res.scalars().all())

        # Populate missing scoring metadata on historical StageAttempt rows
        best_so_far_tp: dict[str, float] = {}
        best_rows_map: dict[str, UserExerciseBest] = {}

        existing_best_res = await db.execute(
            select(UserExerciseBest).where(UserExerciseBest.user_id == user.id)
        )
        for row in existing_best_res.scalars().all():
            stage_meta_for_row = EXERCISE_BY_STAGE.get(row.stage_number)
            if (
                stage_meta_for_row is not None
                and row.exercise_id != stage_meta_for_row.exercise_id
            ):
                row.exercise_id = stage_meta_for_row.exercise_id
            best_rows_map[row.exercise_id] = row
            best_so_far_tp[row.exercise_id] = row.best_training_points

        existing_ledger_res = await db.execute(
            select(CognitivePointLedger).where(CognitivePointLedger.user_id == user.id)
        )
        ledger_exists = existing_ledger_res.scalars().first() is not None

        for att in attempts:
            ex_meta = EXERCISE_BY_STAGE.get(att.stage_number)
            if ex_meta is None:
                continue

            if not att.exercise_id:
                att.exercise_id = ex_meta.exercise_id
            stars = (
                att.earned_stars
                if att.earned_stars is not None
                else score_to_stars(att.score, ex_meta.max_stars)
            )
            if att.earned_stars is None:
                att.earned_stars = stars
            if not att.difficulty:
                att.difficulty = ex_meta.difficulty
            att.max_stars = ex_meta.max_stars

            if stars <= 0:
                continue

            tp_total, _ = compute_training_points(
                ex_meta.base_cognitive_points,
                stars,
                ex_meta.max_stars,
                ex_meta.difficulty,
                ex_meta.cognitive_weights,
            )

            best_row = best_rows_map.get(ex_meta.exercise_id)
            if best_row is None:
                best_row = UserExerciseBest(
                    user_id=user.id,
                    exercise_id=ex_meta.exercise_id,
                    stage_number=att.stage_number,
                    best_score=att.score,
                    best_stars=stars,
                    max_stars=ex_meta.max_stars,
                    best_training_points=round(tp_total, 4),
                    difficulty=ex_meta.difficulty,
                    metadata_version=ex_meta.metadata_version,
                    scoring_version=ex_meta.scoring_version,
                    first_completed_at=att.completed_at,
                    best_achieved_at=att.completed_at,
                    updated_at=now,
                )
                db.add(best_row)
                best_rows_map[ex_meta.exercise_id] = best_row
                bests_created += 1
            else:
                if att.score > best_row.best_score:
                    best_row.best_score = att.score
                if stars > best_row.best_stars or tp_total > best_row.best_training_points:
                    best_row.best_stars = max(best_row.best_stars, stars)
                    best_row.best_training_points = max(
                        best_row.best_training_points, round(tp_total, 4)
                    )
                    best_row.best_achieved_at = att.completed_at

            if not ledger_exists:
                prev_tp = best_so_far_tp.get(ex_meta.exercise_id, 0.0)
                delta_total, delta_dims = compute_incremental_delta(
                    prev_tp, tp_total, ex_meta.cognitive_weights
                )
                if delta_total > 1e-6:
                    att.cognitive_points_awarded = round(delta_total, 4)
                    for dim, pts in delta_dims.items():
                        if pts > 1e-6:
                            db.add(
                                CognitivePointLedger(
                                    user_id=user.id,
                                    attempt_id=att.id,
                                    exercise_id=ex_meta.exercise_id,
                                    dimension=dim,
                                    points_delta=round(pts, 4),
                                    scoring_version=SCORING_VERSION,
                                    created_at=att.completed_at,
                                )
                            )
                    best_so_far_tp[ex_meta.exercise_id] = tp_total

        await db.flush()

        passing = [a for a in attempts if a.score > 0]
        streak_summary = compute_streaks(
            [(a.completed_at, a.points_earned) for a in passing],
            tz_name=user.timezone_name,
            now=now,
        )
        user.streak_days = streak_summary.current_streak

        best_list = list(best_rows_map.values())
        profile = compute_proficiency_profile(
            [
                BestPerfInput(
                    exercise_id=b.exercise_id,
                    best_stars=b.best_stars,
                    max_stars=b.max_stars,
                    difficulty=b.difficulty,
                )
                for b in best_list
            ],
            EXERCISE_BY_ID,
        )
        tp_totals = await _load_training_points_totals(db, user.id)

        await ensure_previous_week_snapshot(
            db, user, passing, user.timezone_name, now, refresh_existing=True
        )
        await upsert_current_snapshot(db, user, profile, tp_totals, now)
        if passing:
            first_profile, first_tp = compute_as_of_profile(passing[:1], passing[0].completed_at)
            await maybe_create_or_update_baseline(
                db, user, best_list, first_profile, first_tp, passing[0].completed_at, source="reconstructed"
            )
        await maybe_create_or_update_baseline(
            db, user, best_list, profile, tp_totals, now, source="reconstructed"
        )

        completed_nums = {b.stage_number for b in best_list if b.best_stars > 0}
        chapter1_done = {1, 2, 3, 4, 5}.issubset(completed_nums)
        assessed_scores = [
            int(round(profile.scores_map[d]))
            for d in COGNITIVE_DIMENSIONS
            if profile.scores_map.get(d) is not None
        ]
        eval_ctx = AchievementEvalContext(
            workouts_completed=len(passing),
            chapter1_completed=chapter1_done,
            unique_exercises_completed=len([b for b in best_list if b.best_stars > 0]),
            max_star_unique_exercises=len(
                [b for b in best_list if b.best_stars >= b.max_stars]
            ),
            longest_streak_days=streak_summary.longest_streak,
            total_xp=user.clarity_points,
            all_six_min_proficiency=(
                min(assessed_scores)
                if len(assessed_scores) == len(COGNITIVE_DIMENSIONS)
                else 0
            ),
        )
        newly, _ = await sync_user_achievements(
            db, user.id, eval_ctx, unlock_source="backfilled", now=now
        )
        achievements_backfilled += len(newly)
        users_processed += 1

    await db.commit()
    return {
        "users_processed": users_processed,
        "bests_created": bests_created,
        "achievements_backfilled": achievements_backfilled,
    }
