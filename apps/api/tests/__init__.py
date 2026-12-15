"""Tests create and delete users, so they must never touch a hosted database.

They use TEST_DATABASE_URL, or the docker-compose Postgres when it is unset,
and ignore DATABASE_URL from apps/api/.env.
"""

import os
from urllib.parse import urlsplit

_url = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://rewire:rewire_dev_password@localhost:5433/rewire",
)
if urlsplit(_url).hostname not in {"localhost", "127.0.0.1", "::1"}:
    raise RuntimeError("TEST_DATABASE_URL must point to a local database.")

# Environment variables take priority over .env in app.core.config
os.environ["DATABASE_URL"] = _url
os.environ["APP_ENV"] = "development"
os.environ["DEBUG"] = "false"
# Never send real email or call Stripe from a test
for _name in ("SMTP_USER", "SMTP_PASSWORD", "RESEND_API_KEY"):
    os.environ[_name] = ""
os.environ["STRIPE_SECRET_KEY"] = "sk_test_unit"
os.environ["STRIPE_WEBHOOK_SECRET"] = "whsec_unit_test_secret"
os.environ["FRONTEND_URL"] = "https://app.rewire.test"
