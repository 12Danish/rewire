import asyncio
import unittest
import uuid
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch

from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete

from app.core.database import AsyncSessionLocal, engine
from app.core.security import hash_magic_code
from app.main import app
from app.models.tables import MagicCode, User

SEND = "app.routers.auth.send_magic_code_email"


class ApiTestCase(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        await engine.dispose()
        self.email = f"auth-{uuid.uuid4().hex[:8]}@example.com"
        self.client = AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test"
        )

    async def asyncTearDown(self):
        await self.client.aclose()
        async with AsyncSessionLocal() as db:
            await db.execute(delete(User).where(User.email == self.email))
            await db.execute(delete(MagicCode).where(MagicCode.email == self.email))
            await db.commit()
        await engine.dispose()

    async def add_user(self, **kwargs) -> User:
        async with AsyncSessionLocal() as db:
            user = User(email=self.email, **kwargs)
            db.add(user)
            await db.commit()
            return user

    async def request_code(self, send: AsyncMock, headers=None):
        with patch(SEND, send):
            return await self.client.post(
                "/auth/request-code", json={"email": self.email}, headers=headers
            )

    async def verify(self, code: str):
        return await self.client.post(
            "/auth/verify-code", json={"email": self.email, "code": code}
        )


class AuthTests(ApiTestCase):
    async def test_code_sign_in_and_single_use(self):
        send = AsyncMock(return_value=True)
        res = await self.request_code(send)
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()["requires_code"])
        self.assertIsNone(res.json()["access_token"])
        code = send.await_args.args[1]

        self.assertEqual((await self.verify(code)).status_code, 200)
        self.assertEqual((await self.verify(code)).status_code, 400)

    async def test_verified_email_alone_never_returns_a_session(self):
        await self.add_user(is_verified=True, is_lifetime_pro=True)
        send = AsyncMock(return_value=True)
        res = await self.request_code(send)
        self.assertEqual(
            res.json(),
            {
                "requires_code": True,
                "email_sent": True,
                "access_token": None,
                "user": None,
                "dev_code": None,
            },
        )
        res = await self.verify(send.await_args.args[1])
        self.assertTrue(res.json()["user"]["is_lifetime_pro"])

    async def test_rapid_repeat_does_not_send_second_email(self):
        send = AsyncMock(return_value=True)
        await self.request_code(send)
        res = await self.request_code(send)
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()["requires_code"])
        self.assertEqual(send.await_count, 1)
        self.assertEqual(
            (await self.verify(send.await_args.args[1])).status_code, 200
        )

    async def test_failed_delivery_can_be_retried_immediately(self):
        res = await self.request_code(AsyncMock(side_effect=RuntimeError("down")))
        self.assertEqual(res.status_code, 503)
        send = AsyncMock(return_value=True)
        self.assertEqual((await self.request_code(send)).status_code, 200)
        self.assertEqual(send.await_count, 1)

    async def add_codes(self, count: int, **kwargs):
        now = datetime.now(timezone.utc)
        async with AsyncSessionLocal() as db:
            db.add_all(
                MagicCode(
                    **{"email": self.email, **kwargs},
                    code_hash="x",
                    created_at=now - timedelta(minutes=2 + i % 50),
                    expires_at=now + timedelta(minutes=5),
                )
                for i in range(count)
            )
            await db.commit()

    async def test_hourly_cap_per_email(self):
        await self.add_codes(10)
        send = AsyncMock(return_value=True)
        self.assertEqual((await self.request_code(send)).status_code, 429)
        send.assert_not_awaited()

    async def test_hourly_cap_uses_the_visitor_address_not_the_proxy(self):
        address = f"test-{uuid.uuid4()}"
        other = f"other-{self.email}"
        await self.add_codes(
            60, email=other, request_ip_hash=hash_magic_code("request-ip", address)
        )
        try:
            send = AsyncMock(return_value=True)
            res = await self.request_code(send, {"cf-connecting-ip": address})
            self.assertEqual(res.status_code, 429)
            # Another visitor behind the same proxy is unaffected
            res = await self.request_code(send, {"cf-connecting-ip": "elsewhere"})
            self.assertEqual(res.status_code, 200)
        finally:
            async with AsyncSessionLocal() as db:
                await db.execute(delete(MagicCode).where(MagicCode.email == other))
                await db.commit()

    async def test_simultaneous_requests_send_one_email(self):
        send = AsyncMock(return_value=True)
        with patch(SEND, send):
            results = await asyncio.gather(
                *(
                    self.client.post("/auth/request-code", json={"email": self.email})
                    for _ in range(3)
                )
            )
        self.assertEqual([r.status_code for r in results], [200, 200, 200])
        send.assert_awaited_once()

    async def test_code_is_burned_after_five_wrong_guesses(self):
        send = AsyncMock(return_value=True)
        await self.request_code(send)
        code = send.await_args.args[1]
        wrong = "000000"  # generated codes start at 100000
        for _ in range(5):
            self.assertEqual((await self.verify(wrong)).status_code, 400)
        self.assertEqual((await self.verify(code)).status_code, 400)

        # A new code still works
        self.assertEqual((await self.request_code(send)).status_code, 200)
        self.assertEqual(
            (await self.verify(send.await_args.args[1])).status_code, 200
        )

    async def test_four_wrong_guesses_still_allow_the_right_code(self):
        send = AsyncMock(return_value=True)
        await self.request_code(send)
        for _ in range(4):
            await self.verify("000000")
        self.assertEqual(
            (await self.verify(send.await_args.args[1])).status_code, 200
        )


if __name__ == "__main__":
    unittest.main()
