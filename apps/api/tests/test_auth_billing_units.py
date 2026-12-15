"""Offline regressions for authentication, payment boundaries, and deployment settings."""
import hashlib
import hmac
import json
import time
import unittest
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

from httpx import ASGITransport, AsyncClient
import jwt
from pydantic import ValidationError
import stripe

from app.core.config import Settings, settings
from app.core.database import get_db
from app.core.database_url import database_options
from app.core.security import get_current_user, hash_magic_code
from app.main import app
from app.routers.billing import safe_return_url


class DeploymentUnitTests(unittest.TestCase):
    def test_production_rejects_defaults_debug_and_wildcard_cors(self):
        valid = dict(_env_file=None, app_env="production", debug=False,
                     frontend_url="https://api.example.com", jwt_secret_key="a" * 64,
                     cors_origins=["https://api.example.com"])
        self.assertEqual(Settings(**valid).app_env, "production")
        for overrides in ({"jwt_secret_key": "change-me"}, {"debug": True}, {"cors_origins": ["*"]}):
            with self.assertRaises(ValidationError):
                Settings(**(valid | overrides))

    def test_ssl_url_shared_with_migrations(self):
        url, args = database_options("postgresql://user:password@db.example/test?sslmode=require&channel_binding=require")
        self.assertEqual(url.drivername, "postgresql+asyncpg")
        self.assertNotIn("sslmode", url.query)
        self.assertTrue(args["ssl"].check_hostname)

    def test_return_urls_are_parsed_and_allowlisted(self):
        for value in ("javascript:alert(1)", "https://evil.example", "http://localhost.evil.example", 'rewire://paywall\nBad: header', "rewire://evil"):
            self.assertEqual(safe_return_url(value), "rewire://paywall")
        self.assertEqual(safe_return_url("rewire://paywall?x=1"), "rewire://paywall?x=1")
        with patch.object(settings, "app_env", "production"):
            self.assertEqual(safe_return_url("exp://192.168.1.1:8081"), "rewire://paywall")
            own = "exps://c-12danish-5ppdwn-abc.on.expo.app/--/paywall"
            self.assertEqual(safe_return_url(own), own)
            for other in ("exps://c-someone-5ppdwn-abc.on.expo.app/--/paywall", "exps://c-12danish-a.on.expo.app.evil.example/--/paywall"):
                self.assertEqual(safe_return_url(other), "rewire://paywall")


class AuthBillingUnitTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.db = AsyncMock()
        self.user = SimpleNamespace(id=uuid.uuid4(), email="member@example.com", display_name="Member",
                                    timezone_name="UTC", is_verified=True, is_lifetime_pro=False,
                                    clarity_points=0, streak_days=0, diagnostic_profile=None)
        async def db_override():
            yield self.db
        app.dependency_overrides[get_db] = db_override
        async def user_override():
            return self.user
        app.dependency_overrides[get_current_user] = user_override
        self.client = AsyncClient(transport=ASGITransport(app=app), base_url="http://test")

    async def asyncTearDown(self):
        app.dependency_overrides.clear()
        await self.client.aclose()

    async def test_fifth_wrong_guess_invalidates_code(self):
        code = SimpleNamespace(code_hash=hash_magic_code(self.user.email, "123456"), failed_attempts=4, used_at=None)
        result = MagicMock()
        result.scalar_one_or_none.return_value = code
        self.db.execute.return_value = result
        response = await self.client.post("/auth/verify-code", json={"email": self.user.email, "code": "000000"})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(code.failed_attempts, 5)
        self.assertIsNotNone(code.used_at)
        self.db.commit.assert_awaited_once()

    async def test_refresh_renews_authenticated_session(self):
        response = await self.client.post("/auth/refresh")
        self.assertEqual(response.status_code, 200)
        payload = jwt.decode(response.json()["access_token"], settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        self.assertEqual(payload["sub"], str(self.user.id))
        self.assertGreater(payload["exp"], time.time() + 29 * 86400)

    async def test_refresh_requires_authentication(self):
        app.dependency_overrides.pop(get_current_user)
        response = await self.client.post("/auth/refresh")
        self.assertEqual(response.status_code, 401)

    async def test_existing_hs256_tokens_still_work_and_expired_tokens_fail(self):
        import base64
        def legacy_token(expires):
            # Same standard HS256 format used by the previous JWT library.
            def encode(value):
                return base64.urlsafe_b64encode(json.dumps(value, separators=(",", ":")).encode()).rstrip(b"=")
            header = encode({"alg": "HS256", "typ": "JWT"})
            payload = encode({"sub": str(self.user.id), "email": self.user.email,
                              "iat": int(time.time()) - 100, "exp": expires})
            data = header + b"." + payload
            signature = base64.urlsafe_b64encode(hmac.new(settings.jwt_secret_key.encode(), data, hashlib.sha256).digest()).rstrip(b"=")
            return (data + b"." + signature).decode()
        app.dependency_overrides.pop(get_current_user)
        result = MagicMock()
        result.scalar_one_or_none.return_value = self.user
        self.db.execute.return_value = result
        for expires, expected in [(int(time.time()) + 3600, 200), (int(time.time()) - 1, 401)]:
            response = await self.client.post("/auth/refresh", headers={"Authorization": "Bearer " + legacy_token(expires)})
            self.assertEqual(response.status_code, expected)

    async def test_webhook_fails_closed(self):
        with patch.object(settings, "stripe_webhook_secret", "whsec_unit_test"):
            self.assertEqual((await self.client.post("/billing/webhook", json={})).status_code, 400)
            self.assertEqual((await self.client.post("/billing/webhook", json={}, headers={"stripe-signature": "invalid"})).status_code, 400)
        with patch.object(settings, "stripe_webhook_secret", ""):
            self.assertEqual((await self.client.post("/billing/webhook", json={})).status_code, 503)

    async def test_signed_paid_webhook_and_unpaid_event(self):
        secret = "whsec_unit_test"
        with patch.object(settings, "stripe_webhook_secret", secret), patch("app.routers.billing._mark_session_paid", new=AsyncMock(return_value=True)) as mark:
            for payment_status in ("paid", "unpaid"):
                event = {"type": "checkout.session.completed", "data": {"object": {"id": "cs_test", "payment_status": payment_status}}}
                payload = json.dumps(event)
                timestamp = int(time.time())
                sig = hmac.new(secret.encode(), f"{timestamp}.{payload}".encode(), hashlib.sha256).hexdigest()
                response = await self.client.post("/billing/webhook", content=payload, headers={"stripe-signature": f"t={timestamp},v1={sig}"})
                self.assertEqual(response.status_code, 200)
            self.assertEqual(mark.await_count, 1)

    async def test_other_accounts_payment_cannot_be_claimed(self):
        session = stripe.StripeObject.construct_from({"id": "cs_other", "metadata": {"user_id": str(uuid.uuid4())}, "payment_status": "paid"}, None)
        with patch.object(settings, "stripe_secret_key", "sk_test_unit"), patch("stripe.checkout.Session.retrieve", return_value=session):
            response = await self.client.post("/billing/confirm-session", json={"session_id": "cs_other"})
        self.assertEqual(response.status_code, 403)
        self.db.commit.assert_not_awaited()

    async def test_paid_session_must_match_recorded_amount_and_owner(self):
        self.db.scalar.return_value = SimpleNamespace(user_id=self.user.id, amount_cents=2900)
        session = stripe.StripeObject.construct_from({"id": "cs_bad", "metadata": {"user_id": str(self.user.id)}, "payment_status": "paid", "mode": "payment", "amount_total": 1, "currency": "usd"}, None)
        with patch.object(settings, "stripe_secret_key", "sk_test_unit"), patch("stripe.checkout.Session.retrieve", return_value=session):
            response = await self.client.post("/billing/confirm-session", json={"session_id": "cs_bad"})
        self.assertEqual(response.status_code, 400)
        self.db.commit.assert_not_awaited()

    async def test_game_proof_cannot_be_omitted(self):
        response = await self.client.post("/progress/stages/1/complete", json={"score": 100})
        self.assertEqual(response.status_code, 422)

    async def test_stage_order_enforced_for_skips(self):
        self.db.scalar.return_value = None
        response = await self.client.post("/progress/stages/2/complete", json={"skipped": True})
        self.assertEqual(response.status_code, 409)

    async def test_return_page_reopens_the_app(self):
        response = await self.client.get("/billing/checkout-return", params={"status": "cancelled", "return_url": "rewire:///paywall"})
        self.assertEqual(response.status_code, 200)
        self.assertIn('href="rewire:///paywall?checkout=cancelled"', response.text)
        self.assertIn('window.location.href = "rewire:///paywall?checkout=cancelled"', response.text)

    async def test_malicious_return_link_uses_safe_app_address(self):
        for value in ("javascript:alert(1)", 'rewire://paywall"><script>alert(1)</script>', "rewire://paywall?x=</script><script>alert(1)</script>"):
            response = await self.client.get("/billing/checkout-return", params={"status": "cancelled", "return_url": value})
            self.assertEqual(response.status_code, 200)
            self.assertNotIn("alert(1)</script>", response.text)
            self.assertNotIn("javascript:", response.text)
            self.assertIn('href="rewire://paywall?', response.text)
