from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.tables import (
    CognitivePointLedger,
    CognitiveSnapshot,
    DiagnosticProfile,
    StageAttempt,
    User,
    UserAchievement,
    UserExerciseBest,
)
from app.schemas.progress import (
    AchievementItemOut,
    AchievementUnlockOut,
    AckAchievementsPayload,
    CognitiveDimensionStat,
    CognitiveProfilePayload,
    CompleteStagePayload,
    CompleteStageResponse,
    DailyXpPoint,
    GuestSyncPayload,
    GuestSyncResponse,
    SkillContributionOut,
    StageNode,
    StatsResponse,
    TimelineResponse,
)
from app.services.achievements import (
    AchievementEvalContext,
    evaluate_achievements,
    sync_user_achievements,
)
from app.services.circuit_validator import (
    CircuitValidationError,
    validate_and_score_circuit,
)
from app.services.echo_validator import (
    EchoValidationError,
    validate_and_score_echo,
)
from app.services.cognitive_catalog import (
    ACHIEVEMENT_SEED,
    COGNITIVE_DIMENSIONS,
    DIMENSION_META,
    EXERCISE_BY_ID,
    EXERCISE_BY_STAGE,
    SCORING_VERSION,
)
from app.services.progression import (
    STAGE_CATALOG,
    ensure_previous_week_snapshot,
    maybe_create_or_update_baseline,
    record_stage_completion,
    record_stage_skip,
    seed_reference_tables,
    upsert_current_snapshot,
)
from app.services.scoring import (
    BestPerfInput,
    compute_proficiency_profile,
    generate_cognitive_insight,
    score_to_stars,
)
from app.services.streaks import compute_streaks

router = APIRouter(prefix="/progress", tags=["progress"])

WEEKLY_FREE_LIMIT = 2
GAIN_PER_STAGE_PCT = 8


async def _load_progress_context(
    db: AsyncSession, user: User, tz_name: str | None = None
) -> tuple[int, dict[int, int], set[int], int, list[StageAttempt], int, int]:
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
    skipped_stages: set[int] = set()
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    weekly_free_used = 0
    passing_attempts: list[StageAttempt] = []

    for attempt in attempts:
        if attempt.completion_status == "skipped":
            skipped_stages.add(attempt.stage_number)
        if attempt.score > 0:
            passing_attempts.append(attempt)
            prev = best_by_stage.get(attempt.stage_number, -1)
            if attempt.score > prev:
                best_by_stage[attempt.stage_number] = attempt.score
        ts = attempt.completed_at
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)
        if ts >= week_ago and attempt.score > 0:
            weekly_free_used += 1

    eff_tz = tz_name or user.timezone_name or "UTC"
    streak_summary = compute_streaks(
        [(a.completed_at, a.points_earned) for a in passing_attempts],
        tz_name=eff_tz,
    )

    return (
        baseline,
        best_by_stage,
        skipped_stages,
        weekly_free_used,
        passing_attempts,
        streak_summary.current_streak,
        streak_summary.longest_streak,
    )


@router.get("/timeline", response_model=TimelineResponse)
async def get_timeline(
    tz: str | None = Query(default=None, max_length=64),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TimelineResponse:
    if tz and tz != current_user.timezone_name:
        current_user.timezone_name = tz[:64]

    (
        baseline,
        best_by_stage,
        skipped_stages,
        weekly_free_used,
        _,
        canonical_streak,
        longest_streak,
    ) = await _load_progress_context(db, current_user, tz)

    if current_user.streak_days != canonical_streak:
        current_user.streak_days = canonical_streak
        await db.commit()
    elif tz:
        await db.commit()

    completed_numbers = {num for num, sc in best_by_stage.items() if sc > 0}
    progressed_numbers = completed_numbers | skipped_stages
    highest_progressed = max(progressed_numbers, default=0)

    stages: list[StageNode] = []
    total_stars = 0
    max_stars = 0
    for meta in STAGE_CATALOG:
        num = int(meta["stage_number"])
        requires_pro = bool(meta["requires_pro"])
        ex_meta = EXERCISE_BY_STAGE.get(num)
        stage_max_stars = ex_meta.max_stars if ex_meta else 3
        max_stars += stage_max_stars

        if num in completed_numbers:
            node_status = "completed"
            best_sc = best_by_stage.get(num)
            stars = score_to_stars(best_sc or 0, stage_max_stars)
            total_stars += stars
        elif num in skipped_stages:
            node_status = "skipped"
            best_sc = 0
            stars = 0
        elif requires_pro and not current_user.is_lifetime_pro:
            node_status = "pro_locked"
            best_sc = None
            stars = 0
        elif num == highest_progressed + 1:
            node_status = "current"
            best_sc = None
            stars = 0
        else:
            node_status = "locked"
            best_sc = None
            stars = 0

        stages.append(
            StageNode(
                stage_number=num,
                exercise_id=str(meta["exercise_id"]),
                title=str(meta["title"]),
                subtitle=str(meta["subtitle"]),
                pillar=str(meta["pillar"]),
                duration_label=str(meta["duration_label"]),
                xp_reward=int(meta["xp_reward"]),
                requires_pro=requires_pro,
                status=node_status,
                best_score=best_sc,
                best_stars=stars,
                max_stars=stage_max_stars,
                difficulty=ex_meta.difficulty if ex_meta else "beginner",
            )
        )

    completed_count = len(completed_numbers)
    gain_pct = completed_count * GAIN_PER_STAGE_PCT
    clarity_score = min(99, baseline + gain_pct)
    should_show_paywall = (
        not current_user.is_lifetime_pro and {1, 2}.issubset(progressed_numbers)
    )

    return TimelineResponse(
        clarity_points=current_user.clarity_points,
        streak_days=canonical_streak,
        longest_streak=longest_streak,
        is_lifetime_pro=current_user.is_lifetime_pro,
        baseline_score=baseline,
        clarity_score=clarity_score,
        mental_power_gain_pct=gain_pct,
        completed_stages_count=completed_count,
        total_stars=total_stars,
        max_stars=max_stars,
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
            detail="Unlock Lifetime Pro to access Stages 3 and beyond.",
        )

    if stage_number > 1:
        previous = await db.scalar(select(StageAttempt.id).where(
            StageAttempt.user_id == current_user.id,
            StageAttempt.stage_number == stage_number - 1,
            (StageAttempt.score > 0) | (StageAttempt.completion_status == "skipped"),
        ).limit(1))
        if previous is None:
            raise HTTPException(status_code=409, detail="Complete or skip the previous stage first.")
    if not payload.skipped and ((stage_number == 1 and payload.circuit is None)
                                or (stage_number == 2 and payload.echo is None)):
        raise HTTPException(status_code=422, detail="Game details are required to save this result.")

    if payload.skipped:
        outcome = await record_stage_skip(
            db=db,
            user=current_user,
            stage_number=stage_number,
            idempotency_key=payload.idempotency_key,
            tz_name=payload.tz,
        )
    else:
        effective_score = payload.score
        if payload.circuit is not None:
            if stage_number != 1:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Circuit submission is only valid for Stage 1.",
                )
            try:
                validated = validate_and_score_circuit(
                    puzzle_id=payload.circuit.puzzle_id,
                    puzzle_version=payload.circuit.puzzle_version,
                    moves=[(m.row, m.col) for m in payload.circuit.moves],
                    elapsed_ms=payload.circuit.elapsed_ms,
                )
            except CircuitValidationError as exc:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail={"code": exc.code, "message": exc.message},
                ) from exc
            effective_score = validated.normalized_score
        elif payload.echo is not None:
            if stage_number != 2:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Echo submission is only valid for Stage 2.",
                )
            try:
                validated_echo = validate_and_score_echo(
                    challenge_id=payload.echo.challenge_id,
                    config_version=payload.echo.config_version,
                    submitted_rounds=[
                        (r.round_index, list(r.recalled_nodes))
                        for r in payload.echo.rounds
                    ],
                    elapsed_ms=payload.echo.elapsed_ms,
                )
            except EchoValidationError as exc:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail={"code": exc.code, "message": exc.message},
                ) from exc
            effective_score = validated_echo.normalized_score

        try:
            outcome = await record_stage_completion(
                db=db,
                user=current_user,
                stage_number=stage_number,
                score=effective_score,
                idempotency_key=payload.idempotency_key,
                tz_name=payload.tz,
            )
        except ValueError as exc:
            if str(exc) == "idempotency_conflict":
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Idempotency key was already used for a different attempt.",
                ) from exc
            raise

    return CompleteStageResponse(
        stage_number=outcome.stage_number,
        score=outcome.score,
        earned_stars=outcome.earned_stars,
        max_stars=outcome.max_stars,
        points_earned=outcome.points_earned,
        cognitive_points_earned=outcome.cognitive_points_earned,
        skill_contributions=[
            SkillContributionOut(
                dimension=item.dimension,
                name=item.name,
                points=item.points,
            )
            for item in outcome.skill_contributions
        ],
        is_replay_without_gain=outcome.is_replay_without_gain,
        newly_unlocked_achievements=[
            AchievementUnlockOut(
                id=a.id,
                name=a.name,
                description=a.description,
                icon_key=a.icon_key,
            )
            for a in outcome.newly_unlocked_achievements
        ],
        total_clarity_points=outcome.total_clarity_points,
        streak_days=outcome.streak_days,
        clarity_score=outcome.clarity_score,
        mental_power_gain_pct=outcome.mental_power_gain_pct,
        should_show_paywall=outcome.should_show_paywall,
    )


@router.post("/sync-guest", response_model=GuestSyncResponse)
async def sync_guest_circuit(
    payload: GuestSyncPayload,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> GuestSyncResponse:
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

    if payload.skipped:
        outcome = await record_stage_skip(
            db=db,
            user=current_user,
            stage_number=1,
            idempotency_key=f"guest-{payload.attempt_id}",
        )
        return GuestSyncResponse(
            synced=True,
            applied=True,
            reason="skipped",
            stage_number=1,
            score=0,
            points_awarded=0,
            total_clarity_points=outcome.total_clarity_points,
            streak_days=outcome.streak_days,
        )

    try:
        validated = validate_and_score_circuit(
            puzzle_id=payload.puzzle_id,
            puzzle_version=payload.puzzle_version,
            moves=[(m.row, m.col) for m in payload.moves],
            elapsed_ms=payload.elapsed_ms,
        )
    except CircuitValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": exc.code, "message": exc.message},
        ) from exc

    outcome = await record_stage_completion(
        db=db,
        user=current_user,
        stage_number=1,
        score=validated.normalized_score,
        idempotency_key=f"guest-{payload.attempt_id}",
    )

    return GuestSyncResponse(
        synced=True,
        applied=True,
        reason="imported",
        stage_number=1,
        score=outcome.score,
        points_awarded=outcome.points_earned,
        total_clarity_points=outcome.total_clarity_points,
        streak_days=outcome.streak_days,
    )


@router.get("/stats", response_model=StatsResponse)
async def get_stats(
    tz: str | None = Query(default=None, max_length=64),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StatsResponse:
    await seed_reference_tables(db)

    effective_tz = tz or current_user.timezone_name or "UTC"
    if tz and tz != current_user.timezone_name:
        current_user.timezone_name = tz[:64]

    attempts_res = await db.execute(
        select(StageAttempt).where(StageAttempt.user_id == current_user.id)
    )
    attempts = list(attempts_res.scalars().all())
    passing_attempts = [a for a in attempts if a.score > 0]

    streak_summary = compute_streaks(
        [(a.completed_at, a.points_earned) for a in passing_attempts],
        tz_name=effective_tz,
    )
    if current_user.streak_days != streak_summary.current_streak:
        current_user.streak_days = streak_summary.current_streak

    best_res = await db.execute(
        select(UserExerciseBest).where(UserExerciseBest.user_id == current_user.id)
    )
    best_rows = list(best_res.scalars().all())

    # If user has passing attempts but no best rows yet, reconstruct inline cleanly
    if passing_attempts and not best_rows:
        best_map: dict[int, StageAttempt] = {}
        for att in passing_attempts:
            prev = best_map.get(att.stage_number)
            if prev is None or att.score > prev.score:
                best_map[att.stage_number] = att
        for stage_num, att in best_map.items():
            ex_meta = EXERCISE_BY_STAGE.get(stage_num)
            if ex_meta is None:
                continue
            stars = score_to_stars(att.score, ex_meta.max_stars)
            row = UserExerciseBest(
                user_id=current_user.id,
                exercise_id=ex_meta.exercise_id,
                stage_number=stage_num,
                best_score=att.score,
                best_stars=stars,
                max_stars=ex_meta.max_stars,
                best_training_points=round(
                    ex_meta.base_cognitive_points
                    * (stars / ex_meta.max_stars),
                    4,
                ),
                difficulty=ex_meta.difficulty,
                metadata_version=ex_meta.metadata_version,
                scoring_version=ex_meta.scoring_version,
                first_completed_at=att.completed_at,
                best_achieved_at=att.completed_at,
            )
            db.add(row)
            best_rows.append(row)
        await db.flush()

    profile = compute_proficiency_profile(
        [
            BestPerfInput(
                exercise_id=b.exercise_id,
                best_stars=b.best_stars,
                max_stars=b.max_stars,
                difficulty=b.difficulty,
            )
            for b in best_rows
        ],
        EXERCISE_BY_ID,
    )

    ledger_res = await db.execute(
        select(CognitivePointLedger).where(
            CognitivePointLedger.user_id == current_user.id,
            CognitivePointLedger.scoring_version == SCORING_VERSION,
        )
    )
    tp_totals: dict[str, float] = {d: 0.0 for d in COGNITIVE_DIMENSIONS}
    for row in ledger_res.scalars().all():
        if row.dimension in tp_totals:
            tp_totals[row.dimension] += float(row.points_delta)

    now = datetime.now(timezone.utc)
    weekly_snap = await ensure_previous_week_snapshot(
        db, current_user, passing_attempts, effective_tz, now
    )
    await upsert_current_snapshot(db, current_user, profile, tp_totals, now)
    baseline_snap = await maybe_create_or_update_baseline(
        db, current_user, best_rows, profile, tp_totals, now, source="computed"
    )

    completed_stages = {b.stage_number for b in best_rows if b.best_stars > 0}
    chapter1_completed = len(completed_stages.intersection({1, 2, 3, 4, 5}))
    chapter1_total = len(STAGE_CATALOG)
    chapter1_done = {1, 2, 3, 4, 5}.issubset(completed_stages)

    assessed_scores = [
        int(round(profile.scores_map[d]))
        for d in COGNITIVE_DIMENSIONS
        if profile.scores_map.get(d) is not None
    ]
    eval_ctx = AchievementEvalContext(
        workouts_completed=len(passing_attempts),
        chapter1_completed=chapter1_done,
        unique_exercises_completed=len([b for b in best_rows if b.best_stars > 0]),
        max_star_unique_exercises=len(
            [b for b in best_rows if b.best_stars >= b.max_stars]
        ),
        longest_streak_days=streak_summary.longest_streak,
        total_xp=current_user.clarity_points,
        all_six_min_proficiency=(
            min(assessed_scores) if len(assessed_scores) == 6 else 0
        ),
    )
    _, unlocked_map = await sync_user_achievements(
        db, current_user.id, eval_ctx, unlock_source="backfilled", now=now
    )
    await db.commit()

    weekly_scores = weekly_snap.scores if weekly_snap else None
    baseline_scores = baseline_snap.scores if baseline_snap else None
    has_weekly_comparison = bool(
        weekly_scores
        and any(weekly_scores.get(d) is not None for d in COGNITIVE_DIMENSIONS)
    )
    has_baseline = bool(
        baseline_scores
        and any(baseline_scores.get(d) is not None for d in COGNITIVE_DIMENSIONS)
    )

    dimension_stats: list[CognitiveDimensionStat] = []
    for dim in COGNITIVE_DIMENSIONS:
        dp = profile.dimensions[dim]
        meta_info = DIMENSION_META[dim]
        dimension_stats.append(
            CognitiveDimensionStat(
                dimension=dim,
                name=meta_info.name,
                short_label=meta_info.short_label,
                description=meta_info.description,
                current_score=dp.score,
                previous_week_score=(
                    weekly_scores.get(dim) if weekly_scores else None
                ),
                baseline_score=(
                    baseline_scores.get(dim) if baseline_scores else None
                ),
                assessed=dp.assessed,
                exercise_count=dp.exercise_count,
                min_exercises=dp.min_exercises,
                exposure=round(dp.exposure, 2),
                min_exposure=dp.min_exposure,
                training_points=round(tp_totals.get(dim, 0.0), 1),
            )
        )

    insight = generate_cognitive_insight(
        profile.scores_map, weekly_scores, profile.coverage_map
    )

    eval_results = evaluate_achievements(eval_ctx)
    eval_by_id = {r.spec.id: r for r in eval_results}
    achievement_items: list[AchievementItemOut] = []
    for spec in sorted(ACHIEVEMENT_SEED, key=lambda s: s.display_order):
        ua = unlocked_map.get(spec.id)
        ev = eval_by_id.get(spec.id)
        achievement_items.append(
            AchievementItemOut(
                id=spec.id,
                name=spec.name,
                description=spec.description,
                condition_type=spec.condition_type,
                threshold=spec.threshold,
                icon_key=spec.icon_key,
                display_order=spec.display_order,
                unlocked=ua is not None,
                unlocked_at=ua.unlocked_at.isoformat() if ua else None,
                unlock_source=ua.unlock_source if ua else None,
                celebrated=bool(ua and ua.celebrated_at is not None),
                progress_value=ua.progress_value if ua else (ev.progress_value if ev else 0),
            )
        )

    total_stars = sum(b.best_stars for b in best_rows if b.best_stars > 0)
    max_stars = sum(EXERCISE_BY_STAGE[s["stage_number"]].max_stars for s in STAGE_CATALOG)
    display_name = (
        current_user.display_name.strip()
        if current_user.display_name and current_user.display_name.strip()
        else current_user.email.split("@")[0]
    )

    week_points = [
        DailyXpPoint(
            date=wd.date,
            day_label=wd.day_label,
            xp=wd.xp,
            status=wd.status,
            is_today=wd.is_today,
            is_future=wd.is_future,
        )
        for wd in streak_summary.week_days
    ]

    return StatsResponse(
        display_name=display_name,
        email=current_user.email,
        member_since=current_user.created_at.strftime("%b %Y"),
        is_lifetime_pro=current_user.is_lifetime_pro,
        current_chapter_label=(
            f"Chapter 1 · {chapter1_completed}/{chapter1_total} stages"
        ),
        total_xp=current_user.clarity_points,
        total_workouts=len(passing_attempts),
        total_stars=total_stars,
        max_stars=max_stars,
        current_streak=streak_summary.current_streak,
        longest_streak=streak_summary.longest_streak,
        checkin_dates=streak_summary.checkin_dates,
        weekly_xp=week_points,
        week_total_xp=streak_summary.week_total_xp,
        streak_strip=week_points,
        cognitive_profile=CognitiveProfilePayload(
            scoring_version=SCORING_VERSION,
            assessed_count=profile.assessed_count,
            total_dimensions=len(COGNITIVE_DIMENSIONS),
            chapter1_completed=chapter1_completed,
            chapter1_total=chapter1_total,
            has_weekly_comparison=has_weekly_comparison,
            has_baseline=has_baseline,
            insight=insight,
            dimensions=dimension_stats,
        ),
        achievements=achievement_items,
    )


@router.post("/achievements/ack")
async def acknowledge_achievements(
    payload: AckAchievementsPayload,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict[str, int]:
    now = datetime.now(timezone.utc)
    res = await db.execute(
        select(UserAchievement).where(
            UserAchievement.user_id == current_user.id,
            UserAchievement.achievement_id.in_(payload.achievement_ids),
            UserAchievement.celebrated_at.is_(None),
        )
    )
    updated = 0
    for row in res.scalars().all():
        row.celebrated_at = now
        updated += 1
    if updated > 0:
        await db.commit()
    return {"acknowledged": updated}
