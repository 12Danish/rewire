import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.database import get_db
from app.core.email import EMAIL_UNAVAILABLE_MESSAGE, send_magic_code_email
from app.core.rate_limit import SlidingWindowCounter
from app.core.security import (
    create_access_token,
    generate_magic_code,
    get_current_user,
    hash_magic_code,
    normalize_email,
    verify_magic_code_hash,
)
from app.models.tables import MagicCode, StageAttempt, User
from app.schemas.auth import (
    RequestCodePayload,
    RequestCodeResponse,
    UpdateProfilePayload,
    UserResponse,
    VerifyCodePayload,
    VerifyCodeResponse,
)
from app.services.streaks import compute_streaks

router = APIRouter(prefix="/auth", tags=["auth"])

logger = logging.getLogger("rewire.auth")

# Slightly under the app's 30s resend timer so a genuine resend always sends
CODE_COOLDOWN = timedelta(seconds=25)
MAX_CODES_PER_EMAIL_PER_HOUR = 10
MAX_CODE_REQUESTS_PER_IP_PER_HOUR = 60
MAX_FAILED_GUESSES_PER_CODE = 5

_ip_requests = SlidingWindowCounter(window_seconds=3600)
_failed_guesses = SlidingWindowCounter(window_seconds=3600)


def _too_many_codes() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        detail="Too many codes requested. Please try again later.",
    )


@router.post("/request-code", response_model=RequestCodeResponse)
async def request_code(
    request: Request,
    payload: RequestCodePayload,
    db: AsyncSession = Depends(get_db),
) -> RequestCodeResponse:
    email = normalize_email(str(payload.email))

    result = await db.execute(
        select(User)
        .options(selectinload(User.diagnostic_profile))
        .where(User.email == email)
    )
    user = result.scalar_one_or_none()

    # Returning verified user: skip OTP completely ("magic code only the first time")
    if user is not None and user.is_verified:
        token = create_access_token(user.id, user.email)
        return RequestCodeResponse(
            requires_code=False,
            email_sent=False,
            access_token=token,
            user=UserResponse.from_orm_user(user),
        )

    # Set by Cloudflare in front of the deployed API; absent in local development.
    # The socket address is the proxy's, so limiting on it would affect everyone.
    client_ip = request.headers.get("cf-connecting-ip")
    if client_ip and _ip_requests.hit(client_ip) > MAX_CODE_REQUESTS_PER_IP_PER_HOUR:
        raise _too_many_codes()

    now = datetime.now(timezone.utc)
    code_lifetime = timedelta(minutes=settings.magic_code_expire_minutes)
    recent_result = await db.execute(
        select(MagicCode)
        .where(
            MagicCode.email == email,
            MagicCode.expires_at > now - timedelta(hours=1) + code_lifetime,
        )
        .order_by(desc(MagicCode.expires_at))
    )
    recent_codes = list(recent_result.scalars().all())
    if (
        recent_codes
        and recent_codes[0].used_at is None
        and recent_codes[0].expires_at - code_lifetime > now - CODE_COOLDOWN
    ):
        # A code was just emailed and still works: don't send a duplicate
        return RequestCodeResponse(requires_code=True, email_sent=True)
    if len(recent_codes) >= MAX_CODES_PER_EMAIL_PER_HOUR:
        raise _too_many_codes()

    # First-time or unverified user: create user row if needed & issue a 6-digit code
    if user is None:
        user = User(email=email, is_verified=False)
        db.add(user)

    code = generate_magic_code()
    magic_code = MagicCode(
        email=email,
        code_hash=hash_magic_code(email, code),
        expires_at=now + code_lifetime,
    )
    db.add(magic_code)
    await db.commit()

    try:
        email_sent = await send_magic_code_email(email, code)
    except RuntimeError as exc:
        # Never delivered: let the person retry immediately
        await db.delete(magic_code)
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    if not email_sent:
        await db.delete(magic_code)
        await db.commit()
        logger.error("Email delivery is not configured")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=EMAIL_UNAVAILABLE_MESSAGE,
        )

    return RequestCodeResponse(
        requires_code=True,
        email_sent=True,
        dev_code=None,
    )


@router.post("/verify-code", response_model=VerifyCodeResponse)
async def verify_code(
    payload: VerifyCodePayload,
    db: AsyncSession = Depends(get_db),
) -> VerifyCodeResponse:
    email = normalize_email(str(payload.email))
    now = datetime.now(timezone.utc)

    code_result = await db.execute(
        select(MagicCode)
        .where(
            MagicCode.email == email,
            MagicCode.used_at.is_(None),
            MagicCode.expires_at > now,
        )
        .order_by(desc(MagicCode.expires_at))
        .limit(1)
    )
    magic_code = code_result.scalar_one_or_none()

    invalid_code = HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Invalid or expired verification code",
    )
    if magic_code is None:
        raise invalid_code

    # Count before comparing so parallel guesses cannot slip past the limit
    guesses = _failed_guesses.hit(magic_code.id)
    if guesses > MAX_FAILED_GUESSES_PER_CODE:
        raise invalid_code
    if not verify_magic_code_hash(email, payload.code, magic_code.code_hash):
        if guesses == MAX_FAILED_GUESSES_PER_CODE:
            magic_code.used_at = now  # burn the code on every instance
            await db.commit()
        raise invalid_code
    _failed_guesses.clear(magic_code.id)

    user_result = await db.execute(
        select(User)
        .options(selectinload(User.diagnostic_profile))
        .where(User.email == email)
    )
    user = user_result.scalar_one_or_none()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found. Please request a new code.",
        )

    magic_code.used_at = now
    user.is_verified = True
    await db.commit()
    await db.refresh(user)

    token = create_access_token(user.id, user.email)
    return VerifyCodeResponse(
        access_token=token,
        user=UserResponse.from_orm_user(user),
    )


@router.get("/me", response_model=UserResponse)
async def get_me(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    attempts_res = await db.execute(
        select(StageAttempt).where(
            StageAttempt.user_id == current_user.id,
            StageAttempt.score > 0,
        )
    )
    passing = list(attempts_res.scalars().all())
    streak_summary = compute_streaks(
        [(a.completed_at, a.points_earned) for a in passing],
        tz_name=current_user.timezone_name,
    )
    if current_user.streak_days != streak_summary.current_streak:
        current_user.streak_days = streak_summary.current_streak
        await db.commit()
    return UserResponse.from_orm_user(current_user, streak_override=streak_summary.current_streak)


@router.patch("/profile", response_model=UserResponse)
async def update_profile(
    payload: UpdateProfilePayload,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    if payload.display_name is not None:
        cleaned = payload.display_name.strip()
        if not cleaned:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Display name cannot be blank.",
            )
        current_user.display_name = cleaned[:80]
    if payload.timezone_name is not None:
        current_user.timezone_name = payload.timezone_name.strip()[:64] or "UTC"

    await db.commit()
    await db.refresh(current_user)
    return UserResponse.from_orm_user(current_user)
