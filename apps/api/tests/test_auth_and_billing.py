import hashlib
import hmac
import json
import time
import unittest
import uuid
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch

import stripe
from httpx import ASGITransport, AsyncClient
from pydantic import ValidationError
from sqlalchemy import delete, select

from app.core.config import DEFAULT_JWT_SECRET_KEY, Settings, settings
from app.core.database import AsyncSessionLocal, engine
from app.core.security import create_access_token
from app.main import app
from app.models.tables import MagicCode, User
from app.routers.billing import DEFAULT_RETURN_URL, _safe_return_url

SEND = "app.routers.auth.send_magic_code_email"
RETRIEVE = "app.routers.billing.stripe.checkout.Session.retrieve"


class ConfigTests(unittest.TestCase):
    def test_production_rejects_default_or_short_jwt_secret(self):
        for secret in (DEFAULT_JWT_SECRET_KEY, "short"):
            with self.assertRaises(ValidationError):
                Settings(_env_file=None, app_env="production", jwt_secret_key=secret)
        Settings(_env_file=None, app_env="production", jwt_secret_key="x" * 64)


class ReturnUrlTests(unittest.TestCase):
    def test_only_app_frontend_and_localhost_are_allowed(self):
        for url in (
            "rewire://paywall",
            "exp://192.168.1.5:8081/--/paywall",
            "exps://c-demo.on.expo.app/--/paywall",
            "http://localhost:8081/paywall",
            "https://app.rewire.test/paywall",
        ):
            self.assertEqual(_safe_return_url(url), url)
        for url in (
            None,
            "",
            "javascript:alert(1)",
            "java\nscript:alert(1)",
            "data:text/html,x",
            "//evil.test",
            "https://evil.test",
            "https://app.rewire.test.evil.test/",
            "https://app.rewire.test@evil.test/",
            "http://localhost.evil.test/",
            "http://localhost@evil.test/",
            "http://[broken",
        ):
            self.assertEqual(_safe_return_url(url), DEFAULT_RETURN_URL, url)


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

    async def is_pro(self) -> bool:
        async with AsyncSessionLocal() as db:
            return bool(
                await db.scalar(
                    select(User.is_lifetime_pro).where(User.email == self.email)
                )
            )

    async def request_code(self, send: AsyncMock):
        with patch(SEND, send):
            return await self.client.post(
                "/auth/request-code", json={"email": self.email}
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

    async def test_hourly_cap_per_email(self):
        now = datetime.now(timezone.utc)
        async with AsyncSessionLocal() as db:
            db.add_all(
                MagicCode(
                    email=self.email,
                    code_hash="x",
                    # issued between 2 and 11 minutes ago
                    expires_at=now
                    + timedelta(minutes=settings.magic_code_expire_minutes - 2 - i),
                )
                for i in range(10)
            )
            await db.commit()
        send = AsyncMock(return_value=True)
        self.assertEqual((await self.request_code(send)).status_code, 429)
        send.assert_not_awaited()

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


class BillingTests(ApiTestCase):
    def event(self, user_id, payment_status="paid") -> bytes:
        return json.dumps(
            {
                "id": "evt_1",
                "object": "event",
                "type": "checkout.session.completed",
                "data": {
                    "object": {
                        "id": f"cs_{uuid.uuid4().hex}",
                        "object": "checkout.session",
                        "payment_status": payment_status,
                        "metadata": {"user_id": str(user_id)},
                    }
                },
            }
        ).encode()

    def sign(self, body: bytes) -> dict[str, str]:
        ts = int(time.time())
        mac = hmac.new(
            settings.stripe_webhook_secret.encode(),
            f"{ts}.".encode() + body,
            hashlib.sha256,
        ).hexdigest()
        return {"stripe-signature": f"t={ts},v1={mac}"}

    async def test_webhook_requires_valid_signature_and_payment(self):
        user = await self.add_user(is_verified=True)
        body = self.event(user.id)

        async def post(content, headers):
            res = await self.client.post(
                "/billing/webhook", content=content, headers=headers
            )
            return res.status_code

        self.assertEqual(await post(body, {}), 400)
        self.assertEqual(await post(body, {"stripe-signature": "t=1,v1=bad"}), 400)
        with patch.object(settings, "stripe_webhook_secret", "whsec_replace_me"):
            self.assertEqual(await post(body, self.sign(body)), 400)
        self.assertFalse(await self.is_pro())

        unpaid = self.event(user.id, "unpaid")
        self.assertEqual(await post(unpaid, self.sign(unpaid)), 200)
        self.assertFalse(await self.is_pro())

        self.assertEqual(await post(body, self.sign(body)), 200)
        self.assertTrue(await self.is_pro())

    async def test_confirm_session_checks_owner(self):
        user = await self.add_user(is_verified=True)
        headers = {
            "Authorization": f"Bearer {create_access_token(user.id, user.email)}"
        }

        async def confirm(owner):
            session = stripe.checkout.Session.construct_from(
                {
                    "id": "cs_1",
                    "payment_status": "paid",
                    "metadata": {"user_id": str(owner)},
                },
                "sk_test_unit",
            )
            with patch(RETRIEVE, return_value=session):
                return await self.client.post(
                    "/billing/confirm-session",
                    headers=headers,
                    json={"session_id": "cs_1"},
                )

        self.assertEqual((await confirm(uuid.uuid4())).status_code, 403)
        self.assertFalse(await self.is_pro())
        self.assertEqual((await confirm(user.id)).status_code, 200)
        self.assertTrue(await self.is_pro())

    async def test_checkout_return_is_safe(self):
        async def go(url, status="cancelled"):
            return await self.client.get(
                "/billing/checkout-return",
                params={"status": status, "return_url": url},
            )

        res = await go("javascript:alert(1)")
        self.assertEqual(res.headers["location"], "rewire://paywall?checkout=cancelled")
        res = await go("exps://c-demo.on.expo.app/--/paywall")
        self.assertTrue(res.headers["location"].startswith("exps://c-demo.on.expo.app"))

        res = await go("https://app.rewire.test/</script><script>alert(1)</script>\"x")
        self.assertEqual(res.status_code, 200)
        self.assertNotIn("<script>alert(1)", res.text)
        self.assertIn("&quot;x", res.text)  # cannot break out of href
        self.assertIn('\\"x', res.text)  # cannot break out of the JS string


if __name__ == "__main__":
    unittest.main()
