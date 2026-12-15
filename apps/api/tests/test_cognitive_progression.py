from datetime import datetime, timedelta, timezone
import unittest
import uuid

from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete, select

from app.core.database import AsyncSessionLocal, engine
from app.core.security import create_access_token
from app.main import app
from app.models.tables import (
    CognitivePointLedger,
    CognitiveSnapshot,
    StageAttempt,
    User,
    UserAchievement,
    UserExerciseBest,
)
from app.services.achievements import (
    AchievementEvalContext,
    evaluate_achievements,
    sync_user_achievements,
)
from app.services.cognitive_catalog import (
    COGNITIVE_DIMENSIONS,
    CoverageConfig,
    EXERCISE_BY_ID,
    EXERCISE_METADATA_SEED,
    ExerciseMetaSpec,
    validate_exercise_metadata,
)
from app.services.progression import (
    backfill_existing_users,
    compute_as_of_profile,
    ensure_previous_week_snapshot,
    get_previous_week_boundary,
    record_stage_completion,
    seed_reference_tables,
)
from app.services.scoring import (
    BestPerfInput,
    compute_incremental_delta,
    compute_proficiency_profile,
    compute_starting_scores,
    compute_training_points,
    generate_cognitive_insight,
    score_to_stars,
)
from app.services.echo_validator import ECHO_CHALLENGE_SPECS
from app.services.streaks import compute_streaks
from tests.test_circuit_game import OPTIMAL_8_MOVES


def _circuit(extra_turns: int = 0) -> dict:
    """Solved Circuit run; extra full rotations of one tile lower the score."""
    return {
        "puzzle_id": "circuit_001",
        "puzzle_version": 1,
        "moves": [{"row": 3, "col": 0}] * (4 * extra_turns) + OPTIMAL_8_MOVES,
        "elapsed_ms": 20_000,
    }


def _perfect_echo() -> dict:
    spec = ECHO_CHALLENGE_SPECS[("echo_set_01", 1)]
    return {
        "challenge_id": spec.challenge_id,
        "config_version": spec.config_version,
        "elapsed_ms": 46_000,
        "rounds": [
            {"round_index": i, "recalled_nodes": list(nodes)}
            for i, nodes in enumerate(spec.rounds)
        ],
    }


def _weights(
    lr: float = 0.0,
    ps: float = 0.0,
    fa: float = 0.0,
    wm: float = 0.0,
    ct: float = 0.0,
    cr: float = 0.0,
) -> dict[str, float]:
    return {
        "logical_reasoning": lr,
        "problem_solving": ps,
        "focus_attention": fa,
        "working_memory": wm,
        "critical_thinking": ct,
        "creative_thinking": cr,
    }


class CognitiveScoringUnitTests(unittest.TestCase):
    def test_metadata_seed_is_valid_and_unique(self):
        ids = [s.exercise_id for s in EXERCISE_METADATA_SEED]
        self.assertEqual(len(ids), len(set(ids)))
        for spec in EXERCISE_METADATA_SEED:
            validate_exercise_metadata(spec)

    def test_metadata_validation_rejects_bad_inputs(self):
        with self.assertRaises(ValueError):
            validate_exercise_metadata(
                ExerciseMetaSpec(
                    exercise_id="bad_sum",
                    chapter_id="c1",
                    stage_number=99,
                    title="Bad Sum",
                    difficulty="easy",
                    max_stars=3,
                    base_cognitive_points=100,
                    cognitive_weights=_weights(lr=0.5, ps=0.2),
                )
            )
        with self.assertRaises(ValueError):
            validate_exercise_metadata(
                ExerciseMetaSpec(
                    exercise_id="bad_neg",
                    chapter_id="c1",
                    stage_number=98,
                    title="Bad Neg",
                    difficulty="easy",
                    max_stars=3,
                    base_cognitive_points=100,
                    cognitive_weights=_weights(lr=1.1, ps=-0.1),
                )
            )
        with self.assertRaises(ValueError):
            validate_exercise_metadata(
                ExerciseMetaSpec(
                    exercise_id="bad_diff",
                    chapter_id="c1",
                    stage_number=97,
                    title="Bad Diff",
                    difficulty="impossible",
                    max_stars=3,
                    base_cognitive_points=100,
                    cognitive_weights=_weights(lr=1.0),
                )
            )
        with self.assertRaises(ValueError):
            validate_exercise_metadata(
                ExerciseMetaSpec(
                    exercise_id="bad_stars",
                    chapter_id="c1",
                    stage_number=96,
                    title="Bad Stars",
                    difficulty="easy",
                    max_stars=0,
                    base_cognitive_points=100,
                    cognitive_weights=_weights(lr=1.0),
                )
            )

    def test_score_to_stars_boundaries(self):
        self.assertEqual(score_to_stars(0), 0)
        self.assertEqual(score_to_stars(1), 1)
        self.assertEqual(score_to_stars(30), 1)
        self.assertEqual(score_to_stars(31), 2)
        self.assertEqual(score_to_stars(74), 2)
        self.assertEqual(score_to_stars(75), 3)
        self.assertEqual(score_to_stars(100), 3)
        self.assertEqual(score_to_stars(75, max_stars=5), 5)

    def test_training_points_deterministic_fixture(self):
        weights = _weights(lr=0.40, ct=0.30, ps=0.20, fa=0.10)
        total, by_dim = compute_training_points(
            base_points=100,
            earned_stars=2,
            max_stars=3,
            difficulty="medium",
            weights=weights,
        )
        self.assertAlmostEqual(total, 100.0, places=6)
        self.assertAlmostEqual(by_dim["logical_reasoning"], 40.0, places=6)
        self.assertAlmostEqual(by_dim["critical_thinking"], 30.0, places=6)
        self.assertAlmostEqual(by_dim["problem_solving"], 20.0, places=6)
        self.assertAlmostEqual(by_dim["focus_attention"], 10.0, places=6)
        self.assertEqual(by_dim["working_memory"], 0.0)
        self.assertEqual(by_dim["creative_thinking"], 0.0)

    def test_all_difficulty_multipliers_and_star_outcomes(self):
        w = _weights(lr=1.0)
        for diff, mult in [
            ("beginner", 1.00),
            ("easy", 1.25),
            ("medium", 1.50),
            ("hard", 1.75),
            ("expert", 2.00),
        ]:
            t0, _ = compute_training_points(100, 0, 3, diff, w)
            t1, _ = compute_training_points(100, 1, 3, diff, w)
            t3, _ = compute_training_points(100, 3, 3, diff, w)
            self.assertEqual(t0, 0.0)
            self.assertAlmostEqual(t1, 100.0 * (1 / 3) * mult, places=5)
            self.assertAlmostEqual(t3, 100.0 * mult, places=5)

    def test_proficiency_deterministic_fixture_and_coverage_gate(self):
        meta_a = ExerciseMetaSpec(
            exercise_id="ex_a",
            chapter_id="c1",
            stage_number=101,
            title="A",
            difficulty="beginner",
            max_stars=3,
            base_cognitive_points=100,
            cognitive_weights=_weights(lr=0.40, ps=0.60),
        )
        meta_b = ExerciseMetaSpec(
            exercise_id="ex_b",
            chapter_id="c1",
            stage_number=102,
            title="B",
            difficulty="expert",
            max_stars=2,
            base_cognitive_points=100,
            cognitive_weights=_weights(lr=0.20, ps=0.80),
        )
        meta_c = ExerciseMetaSpec(
            exercise_id="ex_c",
            chapter_id="c1",
            stage_number=103,
            title="C",
            difficulty="medium",
            max_stars=3,
            base_cognitive_points=100,
            cognitive_weights=_weights(lr=0.25, ct=0.75),
        )
        meta_map = {"ex_a": meta_a, "ex_b": meta_b, "ex_c": meta_c}

        # Two exercises touching logical_reasoning & problem_solving activate them with
        # confidence smoothing (numerator / (denominator + 0.45)), while untouched
        # critical_thinking stays unassessed at its starting point until an exercise engages it.
        no_start = dict.fromkeys(COGNITIVE_DIMENSIONS, 0.0)
        bests_two = [
            BestPerfInput("ex_a", best_stars=3, max_stars=3, difficulty="beginner"),
            BestPerfInput("ex_b", best_stars=1, max_stars=2, difficulty="expert"),
        ]
        partial = compute_proficiency_profile(bests_two, meta_map, no_start)
        lr_partial = partial.dimensions["logical_reasoning"]
        # numerator = 0.4*1*1 + 0.2*2*0.5 = 0.60, denominator = 0.80, prior = 0.45 => 0.60/1.25 = 48.0
        self.assertAlmostEqual(lr_partial.score, 48.0, places=1)
        self.assertTrue(lr_partial.assessed)
        self.assertFalse(partial.dimensions["critical_thinking"].assessed)
        self.assertEqual(partial.dimensions["critical_thinking"].score, 0.0)

        # Explicit strict coverage gate (min_exercises=3, min_exposure=1.0, prior=0.0) holds scores until 3
        strict_cfg = CoverageConfig(min_exercises=3, min_exposure=1.0, prior_exposure=0.0)
        strict_partial = compute_proficiency_profile(bests_two, meta_map, no_start, strict_cfg)
        self.assertFalse(strict_partial.dimensions["logical_reasoning"].assessed)

        # Adding 3rd exercise raises numerator=0.60+0.375=0.975, denom=1.175, prior=0.45 => 60.0
        bests_three = bests_two + [
            BestPerfInput("ex_c", best_stars=3, max_stars=3, difficulty="medium"),
        ]
        full = compute_proficiency_profile(bests_three, meta_map, no_start)
        lr_full = full.dimensions["logical_reasoning"]
        self.assertTrue(lr_full.assessed)
        self.assertGreater(lr_full.score or 0.0, lr_partial.score or 0.0)
        self.assertGreaterEqual(lr_full.score or 0.0, 0.0)
        self.assertLessEqual(lr_full.score or 0.0, 100.0)

        # Replaying ex_a twice cannot inflate exercise_count or proficiency
        bests_dup = bests_two + [
            BestPerfInput("ex_a", best_stars=2, max_stars=3, difficulty="beginner"),
        ]
        dup_prof = compute_proficiency_profile(bests_dup, meta_map, no_start)
        self.assertEqual(dup_prof.dimensions["logical_reasoning"].exercise_count, 2)
        self.assertAlmostEqual(dup_prof.dimensions["logical_reasoning"].score, 48.0)

    def test_starting_scores_come_from_the_answers(self):
        start = compute_starting_scores(38, "focus")
        self.assertEqual(start["focus_attention"], 30.0)
        self.assertEqual(start["critical_thinking"], 30.0)
        self.assertEqual(start["working_memory"], 38.0)
        # No answers yet: a neutral start for every skill
        self.assertEqual(set(compute_starting_scores(None, None).values()), {42.0})

    def test_starting_point_blends_with_results(self):
        start = compute_starting_scores(38, "synthesis")

        def scores(*bests):
            return compute_proficiency_profile(
                [BestPerfInput(e, s, 3) for e, s in bests], EXERCISE_BY_ID, start
            )

        self.assertEqual(scores().scores_map, start)
        self.assertEqual(scores().assessed_scores, [])

        both = scores(("circuit_001", 3), ("echo_001", 3))
        # README example: (0.45*38 + 0.20*100 + 0.5625*100) / (0.45 + 0.20 + 0.5625)
        self.assertEqual(both.scores_map["working_memory"], 77.0)
        self.assertFalse(both.dimensions["critical_thinking"].assessed)
        self.assertEqual(both.scores_map["critical_thinking"], 38.0)
        # Starting points never count towards the "all six skills" achievement
        self.assertEqual(len(both.assessed_scores), 5)
        insight = generate_cognitive_insight(both.scores_map, None, both.coverage_map)
        self.assertIn("Critical Thinking stays at your starting point", insight or "")

        # More stars on the same game never lowers a score
        one, two, three = (
            scores(("circuit_001", s)).scores_map["problem_solving"] for s in (1, 2, 3)
        )
        self.assertTrue(one < two < three <= 100)

    def test_incremental_training_points_delta_prevents_farming(self):
        w = _weights(lr=0.40, ct=0.30, ps=0.20, fa=0.10)
        # First completion: 100 pts -> +100
        d1, dims1 = compute_incremental_delta(0.0, 100.0, w)
        self.assertAlmostEqual(d1, 100.0)
        self.assertAlmostEqual(dims1["logical_reasoning"], 40.0)
        # Identical or lower replay -> +0
        d_same, _ = compute_incremental_delta(100.0, 100.0, w)
        d_low, _ = compute_incremental_delta(100.0, 75.0, w)
        self.assertEqual(d_same, 0.0)
        self.assertEqual(d_low, 0.0)
        # Improved replay: 150 pts -> +50 incremental
        d_imp, dims_imp = compute_incremental_delta(100.0, 150.0, w)
        self.assertAlmostEqual(d_imp, 50.0)
        self.assertAlmostEqual(dims_imp["logical_reasoning"], 20.0)


class StreakAndSnapshotUnitTests(unittest.TestCase):
    def test_streaks_multi_workout_same_day_consecutive_missed_and_timezone(self):
        # 2026-12-14 01:00 UTC is 2026-12-13 20:00 in America/New_York!
        now_utc = datetime(2026, 12, 14, 18, 0, tzinfo=timezone.utc)
        events = [
            (datetime(2026, 12, 12, 10, 0, tzinfo=timezone.utc), 100),
            (datetime(2026, 12, 13, 12, 0, tzinfo=timezone.utc), 120),
            (datetime(2026, 12, 13, 14, 0, tzinfo=timezone.utc), 90),  # same day!
            (datetime(2026, 12, 14, 9, 0, tzinfo=timezone.utc), 110),
        ]
        summary = compute_streaks(events, tz_name="UTC", now=now_utc)
        self.assertEqual(summary.current_streak, 3)
        self.assertEqual(summary.longest_streak, 3)
        self.assertEqual(summary.checkin_dates, ["2026-12-12", "2026-12-13", "2026-12-14"])
        self.assertEqual(summary.week_total_xp, 110)

        # Midnight boundary check across UTC vs New York
        late_utc = datetime(2026, 12, 14, 2, 30, tzinfo=timezone.utc)  # Dec 13 21:30 NY
        ny_summary = compute_streaks([(late_utc, 100)], tz_name="America/New_York", now=late_utc)
        utc_summary = compute_streaks([(late_utc, 100)], tz_name="UTC", now=late_utc)
        self.assertEqual(ny_summary.checkin_dates, ["2026-12-13"])
        self.assertEqual(utc_summary.checkin_dates, ["2026-12-14"])

        # Gap breaks current streak but keeps longest
        gapped = compute_streaks(
            [
                (datetime(2026, 12, 1, 10, 0, tzinfo=timezone.utc), 100),
                (datetime(2026, 12, 2, 10, 0, tzinfo=timezone.utc), 100),
                (datetime(2026, 12, 3, 10, 0, tzinfo=timezone.utc), 100),
                (datetime(2026, 12, 14, 10, 0, tzinfo=timezone.utc), 100),
            ],
            tz_name="UTC",
            now=now_utc,
        )
        self.assertEqual(gapped.current_streak, 1)
        self.assertEqual(gapped.longest_streak, 3)

    def test_as_of_profile_never_leaks_future_attempts(self):
        uid = uuid.uuid4()
        t_prev = datetime(2026, 12, 13, 18, 0, tzinfo=timezone.utc)
        t_next = datetime(2026, 12, 14, 10, 0, tzinfo=timezone.utc)
        attempts = [
            StageAttempt(
                user_id=uid, stage_number=1, exercise_id="signal_001", score=80,
                earned_stars=3, max_stars=3, difficulty="beginner", points_earned=108,
                completed_at=t_prev,
            ),
            StageAttempt(
                user_id=uid, stage_number=3, exercise_id="first_principles_001", score=90,
                earned_stars=3, max_stars=3, difficulty="medium", points_earned=230,
                completed_at=t_prev,
            ),
            StageAttempt(
                user_id=uid, stage_number=4, exercise_id="steelman_001", score=90,
                earned_stars=3, max_stars=3, difficulty="hard", points_earned=285,
                completed_at=t_next,
            ),
            StageAttempt(
                user_id=uid, stage_number=5, exercise_id="consequences_001", score=90,
                earned_stars=3, max_stars=3, difficulty="hard", points_earned=330,
                completed_at=t_next,
            ),
        ]

        _, cutoff = get_previous_week_boundary("UTC", t_next)
        no_start = dict.fromkeys(COGNITIVE_DIMENSIONS, 0.0)
        prev_prof, _ = compute_as_of_profile(attempts, cutoff, no_start)
        curr_prof, _ = compute_as_of_profile(attempts, t_next, no_start)

        # Before Stages 4 & 5, critical_thinking had only Stage 3 (1 exercise -> 40.0), without leaking Stages 4 & 5
        self.assertEqual(prev_prof.dimensions["critical_thinking"].exercise_count, 1)
        self.assertTrue(prev_prof.dimensions["critical_thinking"].assessed)
        self.assertAlmostEqual(prev_prof.dimensions["critical_thinking"].score or 0.0, 40.0, places=1)
        # By t_next (Stages 1, 3, 4, 5), critical_thinking reaches 3 exercises and higher score (78.2)
        self.assertEqual(curr_prof.dimensions["critical_thinking"].exercise_count, 3)
        self.assertTrue(curr_prof.dimensions["critical_thinking"].assessed)
        self.assertGreater(curr_prof.dimensions["critical_thinking"].score or 0.0, 75.0)
        self.assertLess(curr_prof.dimensions["critical_thinking"].score or 0.0, 100.0)


class AchievementUnitTests(unittest.TestCase):
    def test_all_nine_achievement_thresholds(self):
        none_ctx = AchievementEvalContext(0, False, 0, 0, 0, 0, 0)
        res0 = {r.spec.id: r for r in evaluate_achievements(none_ctx)}
        self.assertFalse(any(r.qualified for r in res0.values()))

        all_ctx = AchievementEvalContext(
            workouts_completed=1,
            chapter1_completed=True,
            unique_exercises_completed=50,
            max_star_unique_exercises=100,
            longest_streak_days=30,
            total_xp=1000,
            all_six_min_proficiency=70,
        )
        res_all = {r.spec.id: r for r in evaluate_achievements(all_ctx)}
        self.assertEqual(len(res_all), 9)
        self.assertTrue(all(r.qualified for r in res_all.values()))


class DatabaseProgressionIntegrationTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.test_email = f"cog2_test_{uuid.uuid4().hex[:8]}@rewire.app"
        async with AsyncSessionLocal() as db:
            await seed_reference_tables(db, force=True)
            user = User(
                email=self.test_email,
                display_name="Ada Lovelace",
                timezone_name="UTC",
                is_verified=True,
                is_lifetime_pro=True,
                clarity_points=0,
                streak_days=0,
            )
            db.add(user)
            await db.commit()
            await db.refresh(user)
            self.user_id = user.id

    async def asyncTearDown(self):
        async with AsyncSessionLocal() as db:
            await db.execute(delete(User).where(User.id == self.user_id))
            await db.commit()
        await engine.dispose()

    async def test_full_completion_replay_idempotency_baseline_and_stats_endpoint(self):
        token = create_access_token(self.user_id, self.test_email)

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            headers = {"Authorization": f"Bearer {token}"}

            # 1. A claimed score without game results is rejected
            r_zero = await client.post(
                "/progress/stages/1/complete",
                headers=headers,
                json={"score": 100, "idempotency_key": f"k-zero-{uuid.uuid4()}", "tz": "UTC"},
            )
            self.assertEqual(r_zero.status_code, 422)
            r_echo = await client.post(
                "/progress/stages/2/complete", headers=headers, json={"score": 100}
            )
            self.assertEqual(r_echo.status_code, 409)  # Stage 1 comes first

            # 2. First passing attempt on Stage 1 with a 12-move solve (2 stars)
            idem_1 = f"k-s1-{uuid.uuid4()}"
            r1 = await client.post(
                "/progress/stages/1/complete",
                headers=headers,
                json={"circuit": _circuit(1), "idempotency_key": idem_1, "tz": "UTC"},
            )
            self.assertEqual(r1.status_code, 200)
            d1 = r1.json()
            self.assertEqual(d1["earned_stars"], 2)
            self.assertGreater(d1["points_earned"], 0)
            self.assertGreater(d1["cognitive_points_earned"], 0)
            self.assertEqual(len(d1["newly_unlocked_achievements"]), 1)
            self.assertEqual(d1["newly_unlocked_achievements"][0]["id"], "first_steps")

            xp_after_first = d1["total_clarity_points"]

            # Stats begin at the starting point and follow the answers given later
            async def skills():
                body = (await client.get("/progress/stats", headers=headers)).json()
                return {d["dimension"]: d for d in body["cognitive_profile"]["dimensions"]}

            self.assertEqual((await skills())["critical_thinking"]["current_score"], 42)
            r_diag = await client.post(
                "/onboarding/diagnostic",
                headers=headers,
                json={
                    "ai_frequency": "several_times",
                    "blank_page_friction": "usually_prompt",
                    "rustiest_skill": "focus",
                    "daily_goal": "10_min",
                },
            )
            self.assertEqual(r_diag.json()["baseline_score"], 38)
            after = await skills()
            self.assertEqual(after["critical_thinking"]["current_score"], 30)
            self.assertFalse(after["critical_thinking"]["assessed"])
            self.assertEqual(after["problem_solving"]["baseline_score"], 38)
            self.assertGreater(after["problem_solving"]["current_score"], 38)

            # 3. Duplicate submission with identical idempotency key does NOT duplicate XP or cognitive pts
            r_dup = await client.post(
                "/progress/stages/1/complete",
                headers=headers,
                json={"circuit": _circuit(1), "idempotency_key": idem_1, "tz": "UTC"},
            )
            self.assertEqual(r_dup.status_code, 200)
            self.assertEqual(r_dup.json()["total_clarity_points"], xp_after_first)
            self.assertEqual(r_dup.json()["newly_unlocked_achievements"], [])

            # 4. Improved replay on Stage 1 (optimal -> 3 stars) grants ONLY incremental cognitive pts
            r_up = await client.post(
                "/progress/stages/1/complete",
                headers=headers,
                json={"circuit": _circuit(), "idempotency_key": f"k-up-{uuid.uuid4()}", "tz": "UTC"},
            )
            self.assertEqual(r_up.status_code, 200)
            self.assertEqual(r_up.json()["earned_stars"], 3)
            self.assertGreater(r_up.json()["cognitive_points_earned"], 0)
            self.assertLess(r_up.json()["cognitive_points_earned"], 45)

            # 5. Lower replay on Stage 1 (20 moves -> 1 star) grants 0 cognitive pts & preserves 3-star best
            r_low = await client.post(
                "/progress/stages/1/complete",
                headers=headers,
                json={"circuit": _circuit(3), "idempotency_key": f"k-low-{uuid.uuid4()}", "tz": "UTC"},
            )
            self.assertEqual(r_low.status_code, 200)
            self.assertTrue(r_low.json()["is_replay_without_gain"])
            self.assertEqual(r_low.json()["cognitive_points_earned"], 0)

            # Complete Stages 2..5 to trigger Chapter 1 Baseline + Awakened achievement
            for stg in [2, 3, 4, 5]:
                rs = await client.post(
                    f"/progress/stages/{stg}/complete",
                    headers=headers,
                    json={
                        "score": 85,
                        "idempotency_key": f"k-s{stg}-{uuid.uuid4()}",
                        "tz": "UTC",
                        **({"echo": _perfect_echo()} if stg == 2 else {}),
                    },
                )
                self.assertEqual(rs.status_code, 200)

            # Stats & Timeline consistency + Baseline immutability check
            tl = (await client.get("/progress/timeline?tz=UTC", headers=headers)).json()
            st = (await client.get("/progress/stats?tz=UTC", headers=headers)).json()
            self.assertEqual(tl["streak_days"], st["current_streak"])
            self.assertEqual(st["total_stars"], 15)
            self.assertTrue(st["cognitive_profile"]["has_baseline"])
            self.assertEqual(st["cognitive_profile"]["assessed_count"], 6)

            # All 6 Chapter 1 dimensions show confidence-smoothed scores in (0, 100)
            dims = {d["dimension"]: d for d in st["cognitive_profile"]["dimensions"]}
            self.assertTrue(dims["working_memory"]["assessed"])
            self.assertGreater(dims["working_memory"]["current_score"], 40.0)
            self.assertTrue(dims["critical_thinking"]["assessed"])
            self.assertGreater(dims["critical_thinking"]["current_score"], 75.0)
            self.assertLess(dims["critical_thinking"]["current_score"], 100.0)

            # Test PATCH /auth/profile
            prof_res = await client.patch(
                "/auth/profile",
                headers=headers,
                json={"display_name": "Alan Turing", "timezone_name": "Europe/London"},
            )
            self.assertEqual(prof_res.status_code, 200)
            self.assertEqual(prof_res.json()["display_name"], "Alan Turing")

            # Test achievement ack
            ack_res = await client.post(
                "/progress/achievements/ack",
                headers=headers,
                json={"achievement_ids": ["first_steps", "awakened"]},
            )
            self.assertEqual(ack_res.status_code, 200)
            self.assertEqual(ack_res.json()["acknowledged"], 2)


if __name__ == "__main__":
    unittest.main()
