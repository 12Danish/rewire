import unittest
import uuid

from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete

from app.core.database import AsyncSessionLocal, engine
from app.core.security import create_access_token
from app.main import app
from app.models.tables import User
from app.services.echo_validator import (
    ECHO_CHALLENGE_SPECS,
    EchoValidationError,
    validate_and_score_echo,
)
from app.services.progression import seed_reference_tables

SET_01_R1 = ["n0", "n4", "n2"]
SET_01_R2 = ["n3", "n1", "n5", "n7", "n6"]
SET_01_R3 = ["n6", "n3", "n0", "n1", "n4", "n5", "n8"]

from tests.test_circuit_game import OPTIMAL_8_MOVES


class EchoValidatorUnitTests(unittest.TestCase):
    def test_all_six_curated_sets_and_star_tiers(self):
        self.assertEqual(len(ECHO_CHALLENGE_SPECS), 6)

        # 3/3 restored -> 3 stars, normalized 100, 100% accuracy, longest 7
        res3 = validate_and_score_echo(
            "echo_set_01",
            1,
            [(0, SET_01_R1), (1, SET_01_R2), (2, SET_01_R3)],
            46_000,
        )
        self.assertEqual(res3.earned_stars, 3)
        self.assertEqual(res3.normalized_score, 100)
        self.assertEqual(res3.successful_rounds, 3)
        self.assertEqual(res3.recall_accuracy_pct, 100)
        self.assertEqual(res3.longest_sequence, 7)

        # 2/3 restored (R3 misses on 4th node after 3 correct) -> 2 stars, 67, 11/15 = 73%, longest 5
        res2 = validate_and_score_echo(
            "echo_set_01",
            1,
            [(0, SET_01_R1), (1, SET_01_R2), (2, ["n6", "n3", "n0", "n8"])],
            42_500,
        )
        self.assertEqual(res2.earned_stars, 2)
        self.assertEqual(res2.normalized_score, 67)
        self.assertEqual(res2.total_correct_nodes, 11)
        self.assertEqual(res2.total_expected_nodes, 15)
        self.assertEqual(res2.recall_accuracy_pct, 73)
        self.assertEqual(res2.longest_sequence, 5)

        # 1/3 restored -> 1 star, 30, longest 3
        res1 = validate_and_score_echo(
            "echo_set_01",
            1,
            [(0, SET_01_R1), (1, ["n3", "n8"]), (2, ["n0"])],
            31_000,
        )
        self.assertEqual(res1.earned_stars, 1)
        self.assertEqual(res1.normalized_score, 30)
        self.assertEqual(res1.longest_sequence, 3)

        # 0/3 restored -> 0 stars, 0 score, longest 0
        res0 = validate_and_score_echo(
            "echo_set_01",
            1,
            [(0, ["n8"]), (1, ["n0"]), (2, ["n1"])],
            22_000,
        )
        self.assertEqual(res0.earned_stars, 0)
        self.assertEqual(res0.normalized_score, 0)
        self.assertEqual(res0.longest_sequence, 0)

    def test_rejects_malformed_echo_submissions(self):
        valid = [(0, SET_01_R1), (1, SET_01_R2), (2, SET_01_R3)]

        with self.assertRaises(EchoValidationError) as ctx_id:
            validate_and_score_echo("unknown_set", 1, valid, 20_000)
        self.assertEqual(ctx_id.exception.code, "invalid_challenge_id")

        with self.assertRaises(EchoValidationError) as ctx_ver:
            validate_and_score_echo("echo_set_01", 9, valid, 20_000)
        self.assertEqual(ctx_ver.exception.code, "invalid_config_version")

        with self.assertRaises(EchoValidationError) as ctx_time:
            validate_and_score_echo("echo_set_01", 1, valid, 200)
        self.assertEqual(ctx_time.exception.code, "invalid_elapsed_time")

        with self.assertRaises(EchoValidationError) as ctx_cnt:
            validate_and_score_echo("echo_set_01", 1, valid[:2], 20_000)
        self.assertEqual(ctx_cnt.exception.code, "invalid_round_count")

        with self.assertRaises(EchoValidationError) as ctx_dup:
            validate_and_score_echo(
                "echo_set_01", 1, [(0, SET_01_R1), (0, SET_01_R1), (2, SET_01_R3)], 20_000
            )
        self.assertEqual(ctx_dup.exception.code, "duplicate_round_index")

        with self.assertRaises(EchoValidationError) as ctx_node:
            validate_and_score_echo(
                "echo_set_01", 1, [(0, ["n99"]), (1, SET_01_R2), (2, SET_01_R3)], 20_000
            )
        self.assertEqual(ctx_node.exception.code, "invalid_node_id")

        # Extra nodes after a mismatch must be rejected
        with self.assertRaises(EchoValidationError) as ctx_extra:
            validate_and_score_echo(
                "echo_set_01",
                1,
                [(0, ["n8", "n4", "n2"]), (1, SET_01_R2), (2, SET_01_R3)],
                20_000,
            )
        self.assertEqual(ctx_extra.exception.code, "invalid_recall_sequence")

        # Truncated round with no mismatch must be rejected
        with self.assertRaises(EchoValidationError) as ctx_short:
            validate_and_score_echo(
                "echo_set_01",
                1,
                [(0, ["n0", "n4"]), (1, SET_01_R2), (2, SET_01_R3)],
                20_000,
            )
        self.assertEqual(ctx_short.exception.code, "invalid_recall_sequence")


class EchoApiIntegrationTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        await engine.dispose()
        self.email = f"echo-test-{uuid.uuid4().hex[:8]}@rewire.test"
        async with AsyncSessionLocal() as db:
            await seed_reference_tables(db, force=True)
            user = User(
                email=self.email,
                display_name="Echo Tester",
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

    async def test_echo_authoritative_scoring_zero_star_retry_idempotency_and_unlock(self):
        token = create_access_token(self.user_id, self.email)
        headers = {"Authorization": f"Bearer {token}"}

        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test"
        ) as client:
            # 0. Complete Stage 1 first so Stage 2 is active
            r_s1 = await client.post(
                "/progress/stages/1/complete",
                headers=headers,
                json={
                    "idempotency_key": f"s1-{uuid.uuid4()}",
                    "tz": "UTC",
                    "circuit": {
                        "puzzle_id": "circuit_001",
                        "puzzle_version": 1,
                        "moves": OPTIMAL_8_MOVES,
                        "elapsed_ms": 20_000,
                    },
                },
            )
            self.assertEqual(r_s1.status_code, 200)
            xp_after_s1 = r_s1.json()["total_clarity_points"]

            # 1. Zero-star Echo run (0/3 restored) awards 0 XP and keeps Stage 3 locked
            r_zero = await client.post(
                "/progress/stages/2/complete",
                headers=headers,
                json={
                    "score": 100,  # spoofed client score must be overridden to 0
                    "idempotency_key": f"echo-zero-{uuid.uuid4()}",
                    "tz": "UTC",
                    "echo": {
                        "challenge_id": "echo_set_01",
                        "config_version": 1,
                        "elapsed_ms": 25_000,
                        "rounds": [
                            {"round_index": 0, "recalled_nodes": ["n8"]},
                            {"round_index": 1, "recalled_nodes": ["n0"]},
                            {"round_index": 2, "recalled_nodes": ["n2"]},
                        ],
                    },
                },
            )
            self.assertEqual(r_zero.status_code, 200)
            z_data = r_zero.json()
            self.assertEqual(z_data["score"], 0)
            self.assertEqual(z_data["earned_stars"], 0)
            self.assertEqual(z_data["points_earned"], 0)
            self.assertEqual(z_data["total_clarity_points"], xp_after_s1)

            r_tl0 = await client.get("/progress/timeline?tz=UTC", headers=headers)
            stages0 = {s["stage_number"]: s for s in r_tl0.json()["stages"]}
            self.assertEqual(stages0[2]["title"], "echo.")
            self.assertEqual(stages0[2]["exercise_id"], "echo_001")
            self.assertEqual(stages0[2]["status"], "current")
            self.assertEqual(stages0[3]["status"], "pro_locked")

            # 2. Spoofed score=100 on a 2/3 Echo run is overridden authoritatively to 67 (2 stars) & unlocks Stage 3
            idem_2star = f"echo-2star-{uuid.uuid4()}"
            echo_2star_payload = {
                "score": 100,
                "idempotency_key": idem_2star,
                "tz": "UTC",
                "echo": {
                    "challenge_id": "echo_set_01",
                    "config_version": 1,
                    "elapsed_ms": 44_200,
                    "rounds": [
                        {"round_index": 0, "recalled_nodes": SET_01_R1},
                        {"round_index": 1, "recalled_nodes": SET_01_R2},
                        {"round_index": 2, "recalled_nodes": ["n6", "n3", "n8"]},
                    ],
                },
            }
            r_2star = await client.post(
                "/progress/stages/2/complete",
                headers=headers,
                json=echo_2star_payload,
            )
            self.assertEqual(r_2star.status_code, 200)
            d2 = r_2star.json()
            self.assertEqual(d2["score"], 67)
            self.assertEqual(d2["earned_stars"], 2)
            self.assertGreater(d2["points_earned"], 0)
            xp_after_2star = d2["total_clarity_points"]

            # Free user finishes Stage 2 -> Stage 3 remains pro_locked and should_show_paywall turns True
            r_tl1 = await client.get("/progress/timeline?tz=UTC", headers=headers)
            tl1 = r_tl1.json()
            stages1 = {s["stage_number"]: s for s in tl1["stages"]}
            self.assertEqual(stages1[2]["status"], "completed")
            self.assertEqual(stages1[2]["best_stars"], 2)
            self.assertEqual(stages1[3]["status"], "pro_locked")
            self.assertTrue(tl1["should_show_paywall"])

            # 3. Duplicate submission with same idempotency_key does not award extra XP
            r_dup = await client.post(
                "/progress/stages/2/complete",
                headers=headers,
                json=echo_2star_payload,
            )
            self.assertEqual(r_dup.status_code, 200)
            self.assertEqual(r_dup.json()["total_clarity_points"], xp_after_2star)

            # 4. Conflicting idempotency_key (3/3 payload reusing 2/3 key) -> 409 Conflict
            r_conflict = await client.post(
                "/progress/stages/2/complete",
                headers=headers,
                json={
                    "score": 100,
                    "idempotency_key": idem_2star,
                    "tz": "UTC",
                    "echo": {
                        "challenge_id": "echo_set_01",
                        "config_version": 1,
                        "elapsed_ms": 41_000,
                        "rounds": [
                            {"round_index": 0, "recalled_nodes": SET_01_R1},
                            {"round_index": 1, "recalled_nodes": SET_01_R2},
                            {"round_index": 2, "recalled_nodes": SET_01_R3},
                        ],
                    },
                },
            )
            self.assertEqual(r_conflict.status_code, 409)

            # 5. Later 0-star replay preserves existing 2-star personal best
            r_zero_replay = await client.post(
                "/progress/stages/2/complete",
                headers=headers,
                json={
                    "score": 0,
                    "idempotency_key": f"echo-zero-replay-{uuid.uuid4()}",
                    "tz": "UTC",
                    "echo": {
                        "challenge_id": "echo_set_01",
                        "config_version": 1,
                        "elapsed_ms": 18_000,
                        "rounds": [
                            {"round_index": 0, "recalled_nodes": ["n7"]},
                            {"round_index": 1, "recalled_nodes": ["n8"]},
                            {"round_index": 2, "recalled_nodes": ["n0"]},
                        ],
                    },
                },
            )
            self.assertEqual(r_zero_replay.status_code, 200)
            r_tl_after = await client.get("/progress/timeline?tz=UTC", headers=headers)
            stages_after = {s["stage_number"]: s for s in r_tl_after.json()["stages"]}
            self.assertEqual(stages_after[2]["best_stars"], 2)
            self.assertEqual(stages_after[3]["status"], "pro_locked")

            # 6. Echo payload sent to wrong stage (Stage 1) -> 422
            r_wrong_stage = await client.post(
                "/progress/stages/1/complete",
                headers=headers,
                json=echo_2star_payload,
            )
            self.assertEqual(r_wrong_stage.status_code, 422)


if __name__ == "__main__":
    unittest.main()
