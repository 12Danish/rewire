"""Serialize OTP issuance/verification across PostgreSQL workers."""
import hashlib
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


async def lock_auth_key(db: AsyncSession, key: str) -> None:
    lock_id = int.from_bytes(hashlib.sha256(key.encode()).digest()[:8], "big", signed=True)
    await db.execute(text("SELECT pg_advisory_xact_lock(:key)"), {"key": lock_id})
