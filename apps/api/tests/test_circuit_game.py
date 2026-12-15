import unittest
import uuid

from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete

from app.core.database import AsyncSessionLocal, engine
from app.core.security import create_access_token
from app.main import app
from app.models.tables import User
from app.services.circuit_validator import (
    CircuitValidationError,
    validate_and_score_circuit,
)
from app.services.progression import seed_reference_tables

OPTIMAL_8_MOVES = [
    {"row": 0, "col": 2},
    {"row": 1, "col": 2},
    {"row": 1, "col": 2},
    {"row": 1, "col": 1},
    {"row": 2, "col": 1},
    {"row": 2, "col": 2},
    {"row": 2, "col": 3},
    {"row": 2, "col": 3},
]


class CircuitValidatorUnitTests(unittest.TestCase):
    def test_valid_optimal_two_star_and_one_star_solutions(self):
        # 8 moves -> 3 stars (score 100, optimal)
        res3 = validate_and_score_circuit(
            "circuit_001",
            1,
            [(m["row"], m["col"]) for m in OPTIMAL_8_MOVES],
            22_000,
        )
        self.assertEqual(res3.earned_stars, 3)
        self.assertEqual(res3.normalized_score, 100)
        self.assertTrue(res3.is_optimal)
        self.assertEqual(res3.move_count, 8)

        # 12 moves (4 extra full rotations on tile (3,0)) -> 2 stars (score 65)
        moves_12 = [(3, 0)] * 4 + [(m["row"], m["col"]) for m in OPTIMAL_8_MOVES]
        res2 = validate_and_score_circuit("circuit_001", 1, moves_12, 38_000)
        self.assertEqual(res2.earned_stars, 2)
        self.assertEqual(res2.normalized_score, 65)
        self.assertFalse(res2.is_optimal)

        # 20 moves (12 extra full rotations on tile (3,0)) -> 1 star (score 30)
        moves_20 = [(3, 0)] * 12 + [(m["row"], m["col"]) for m in OPTIMAL_8_MOVES]
        res1 = validate_and_score_circuit("circuit_001", 1, moves_20, 95_000)
        self.assertEqual(res1.earned_stars, 1)
        self.assertEqual(res1.normalized_score, 30)

    def test_rejects_invalid_puzzle_version_bounds_fixed_and_unsolved(self):
        valid_tuples = [(m["row"], m["col"]) for m in OPTIMAL_8_MOVES]

        with self.assertRaises(CircuitValidationError) as ctx_id:
            validate_and_score_circuit("unknown_puzzle", 1, valid_tuples, 10_000)
        self.assertEqual(ctx_id.exception.code, "invalid_puzzle_id")

        with self.assertRaises(CircuitValidationError) as ctx_ver:
            validate_and_score_circuit("circuit_001", 9, valid_tuples, 10_000)
        self.assertEqual(ctx_ver.exception.code, "invalid_puzzle_version")

        with self.assertRaises(CircuitValidationError) as ctx_oob:
            validate_and_score_circuit("circuit_001", 1, [(4, 0)], 10_000)
        self.assertEqual(ctx_oob.exception.code, "out_of_bounds_move")

        with self.assertRaises(CircuitValidationError) as ctx_src:
            validate_and_score_circuit("circuit_001", 1, [(0, 0)] + valid_tuples, 10_000)
        self.assertEqual(ctx_src.exception.code, "fixed_tile_rotation")

        with self.assertRaises(CircuitValidationError) as ctx_bulb:
            validate_and_score_circuit("circuit_001", 1, [(3, 3)] + valid_tuples, 10_000)
        self.assertEqual(ctx_bulb.exception.code, "fixed_tile_rotation")

        with self.assertRaises(CircuitValidationError) as ctx_unsolved:
            validate_and_score_circuit("circuit_001", 1, [(0, 2)], 10_000)
        self.assertEqual(ctx_unsolved.exception.code, "circuit_unsolved")


class CircuitApiIntegrationTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        await engine.dispose()
        self.free_email = f"circuit-free-{uuid.uuid4().hex[:8]}@rewire.test"
        async with AsyncSessionLocal() as db:
            await seed_reference_tables(db, force=True)
            user = User(
                email=self.free_email,
                display_name="Circuit Tester",
                timezone_name="UTC",
                is_verified=True,
                is_lifetime_pro=False,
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

    async def test_circuit_submission_authoritative_rewards_idempotency_and_guest_sync(self):
        token = create_access_token(self.user_id, self.free_email)
        headers = {"Authorization": f"Bearer {token}"}

        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test"
        ) as client:
            # 1. Guest sync validates moves authoritatively & imports Stage 1 once
            guest_attempt_id = str(uuid.uuid4())
            r_guest = await client.post(
                "/progress/sync-guest",
                headers=headers,
                json={
                    "attempt_id": guest_attempt_id,
                    "game_type": "circuit",
                    "puzzle_id": "circuit_001",
                    "puzzle_version": 1,
                    "moves": OPTIMAL_8_MOVES,
                    "elapsed_ms": 21_500,
                },
            )
            self.assertEqual(r_guest.status_code, 200)
            g_data = r_guest.json()
            self.assertTrue(g_data["applied"])
            self.assertEqual(g_data["score"], 100)
            self.assertGreater(g_data["points_awarded"], 0)
            xp_after_guest = g_data["total_clarity_points"]

            # 2. Repeated guest sync does NOT award duplicate XP
            r_guest_dup = await client.post(
                "/progress/sync-guest",
                headers=headers,
                json={
                    "attempt_id": guest_attempt_id,
                    "game_type": "circuit",
                    "puzzle_id": "circuit_001",
                    "puzzle_version": 1,
                    "moves": OPTIMAL_8_MOVES,
                    "elapsed_ms": 21_500,
                },
            )
            self.assertEqual(r_guest_dup.status_code, 200)
            self.assertFalse(r_guest_dup.json()["applied"])
            self.assertEqual(r_guest_dup.json()["total_clarity_points"], xp_after_guest)

            # 3. Spoofed client score=100 on a 20-move solve is overridden by server to 1 star (score 30)
            moves_20 = [{"row": 3, "col": 0}] * 12 + OPTIMAL_8_MOVES
            idem_20 = f"circuit-20-{uuid.uuid4()}"
            r_spoof = await client.post(
                "/progress/stages/1/complete",
                headers=headers,
                json={
                    "score": 100,
                    "idempotency_key": idem_20,
                    "tz": "UTC",
                    "circuit": {
                        "puzzle_id": "circuit_001",
                        "puzzle_version": 1,
                        "moves": moves_20,
                        "elapsed_ms": 60_000,
                    },
                },
            )
            self.assertEqual(r_spoof.status_code, 200)
            s_data = r_spoof.json()
            self.assertEqual(s_data["score"], 30)
            self.assertEqual(s_data["earned_stars"], 1)
            xp_after_20 = s_data["total_clarity_points"]

            # 4. Duplicate submission with identical idempotency key returns same result, no extra XP
            r_dup = await client.post(
                "/progress/stages/1/complete",
                headers=headers,
                json={
                    "score": 100,
                    "idempotency_key": idem_20,
                    "tz": "UTC",
                    "circuit": {
                        "puzzle_id": "circuit_001",
                        "puzzle_version": 1,
                        "moves": moves_20,
                        "elapsed_ms": 60_000,
                    },
                },
            )
            self.assertEqual(r_dup.status_code, 200)
            self.assertEqual(r_dup.json()["total_clarity_points"], xp_after_20)

            # 5. Conflicting idempotency key (different result with same key) -> 409 Conflict
            r_conflict = await client.post(
                "/progress/stages/1/complete",
                headers=headers,
                json={
                    "score": 100,
                    "idempotency_key": idem_20,
                    "tz": "UTC",
                    "circuit": {
                        "puzzle_id": "circuit_001",
                        "puzzle_version": 1,
                        "moves": OPTIMAL_8_MOVES,
                        "elapsed_ms": 15_000,
                    },
                },
            )
            self.assertEqual(r_conflict.status_code, 409)

            # 6. Unsolved circuit submission -> 422
            r_unsolved = await client.post(
                "/progress/stages/1/complete",
                headers=headers,
                json={
                    "score": 100,
                    "idempotency_key": f"unsolved-{uuid.uuid4()}",
                    "tz": "UTC",
                    "circuit": {
                        "puzzle_id": "circuit_001",
                        "puzzle_version": 1,
                        "moves": [{"row": 0, "col": 2}],
                        "elapsed_ms": 5_000,
                    },
                },
            )
            self.assertEqual(r_unsolved.status_code, 422)

            # 7. Free user remains blocked from Pro Stage 4 (403)
            r_pro = await client.post(
                "/progress/stages/4/complete",
                headers=headers,
                json={"score": 90, "idempotency_key": f"pro-{uuid.uuid4()}", "tz": "UTC"},
            )
            self.assertEqual(r_pro.status_code, 403)

    async def test_skip_stage_and_guest_skip_unlock_next_stage(self):
        token = create_access_token(self.user_id, self.free_email)
        headers = {"Authorization": f"Bearer {token}"}

        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test"
        ) as client:
            # 1. Guest skips Stage 1 and signs up -> sync-guest unlocks Stage 2 with 0 XP / 0 stars
            r_guest_skip = await client.post(
                "/progress/sync-guest",
                headers=headers,
                json={
                    "attempt_id": str(uuid.uuid4()),
                    "game_type": "circuit",
                    "puzzle_id": "circuit_001",
                    "puzzle_version": 1,
                    "moves": [],
                    "elapsed_ms": 0,
                    "skipped": True,
                },
            )
            self.assertEqual(r_guest_skip.status_code, 200)
            gs_data = r_guest_skip.json()
            self.assertTrue(gs_data["applied"])
            self.assertEqual(gs_data["reason"], "skipped")
            self.assertEqual(gs_data["points_awarded"], 0)
            self.assertEqual(gs_data["total_clarity_points"], 0)

            r_tl1 = await client.get("/progress/timeline?tz=UTC", headers=headers)
            self.assertEqual(r_tl1.status_code, 200)
            tl1 = r_tl1.json()
            self.assertEqual(tl1["completed_stages_count"], 0)
            self.assertEqual(tl1["total_stars"], 0)
            stages1 = {s["stage_number"]: s for s in tl1["stages"]}
            self.assertEqual(stages1[1]["status"], "skipped")
            self.assertEqual(stages1[1]["best_stars"], 0)
            self.assertEqual(stages1[2]["status"], "current")
            self.assertEqual(stages1[3]["status"], "pro_locked")

            # 2. Authenticated free user skips Stage 2 -> marks Stage 2 skipped & shows paywall for Stages 3+
            r_skip2 = await client.post(
                "/progress/stages/2/complete",
                headers=headers,
                json={
                    "score": 0,
                    "skipped": True,
                    "idempotency_key": f"skip-stage-2-{uuid.uuid4()}",
                    "tz": "UTC",
                },
            )
            self.assertEqual(r_skip2.status_code, 200)
            s2_data = r_skip2.json()
            self.assertEqual(s2_data["earned_stars"], 0)
            self.assertEqual(s2_data["points_earned"], 0)

            r_tl2 = await client.get("/progress/timeline?tz=UTC", headers=headers)
            self.assertEqual(r_tl2.status_code, 200)
            tl2 = r_tl2.json()
            stages2 = {s["stage_number"]: s for s in tl2["stages"]}
            self.assertEqual(stages2[2]["status"], "skipped")
            self.assertEqual(stages2[3]["status"], "pro_locked")
            self.assertTrue(tl2["should_show_paywall"])


if __name__ == "__main__":
    unittest.main()
