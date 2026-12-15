from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import desc, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.database import get_db
from app.core.email import send_magic_code_email
from app.core.rate_limit import lock_auth_key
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

# Slightly under the app's 30s resend timer so a genuine resend always sends
CODE_COOLDOWN = timedelta(seconds=25)
MAX_CODES_PER_EMAIL_PER_HOUR = 10
MAX_CODES_PER_IP_PER_HOUR = 60  # campuses and offices share one address


@router.post("/request-code", response_model=RequestCodeResponse)
async def request_code(
    payload: RequestCodePayload,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> RequestCodeResponse:
    email = normalize_email(str(payload.email))
    now = datetime.now(timezone.utc)
    # Behind the hosting proxy the socket peer is shared by every user, so only the
    # address reported by Cloudflare can be limited. It is absent in local development.
    client_ip = request.headers.get("cf-connecting-ip")
    ip_hash = hash_magic_code("request-ip", client_ip) if client_ip else None
    if ip_hash:
        await lock_auth_key(db, "ip:" + ip_hash)
    await lock_auth_key(db, "email:" + email)

    latest = await db.scalar(
        select(MagicCode)
        .where(MagicCode.email == email)
        .order_by(MagicCode.created_at.desc())
        .limit(1)
    )
    if (
        latest
        and latest.used_at is None
        and latest.expires_at > now
        and now - latest.created_at < CODE_COOLDOWN
    ):
        # A code was just emailed and still works: don't send a duplicate
        return RequestCodeResponse(requires_code=True, email_sent=True)

    async def codes_in_last_hour(condition) -> int:
        return await db.scalar(
            select(func.count())
            .select_from(MagicCode)
            .where(condition, MagicCode.created_at > now - timedelta(hours=1))
        ) or 0

    if (
        await codes_in_last_hour(MagicCode.email == email) >= MAX_CODES_PER_EMAIL_PER_HOUR
        or ip_hash
        and await codes_in_last_hour(MagicCode.request_ip_hash == ip_hash)
        >= MAX_CODES_PER_IP_PER_HOUR
    ):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many codes requested. Please try again later.",
            headers={"Retry-After": "3600"},
        )

    result = await db.execute(
        select(User)
        .options(selectinload(User.diagnostic_profile))
        .where(User.email == email)
    )
    user = result.scalar_one_or_none()

    # Every fresh sign-in proves email ownership, including verified accounts.
    if user is None:
        user = User(email=email, is_verified=False)
        db.add(user)

    code = generate_magic_code()
    now = datetime.now(timezone.utc)
    magic_code = MagicCode(
        email=email,
        code_hash=hash_magic_code(email, code),
        expires_at=now + timedelta(minutes=settings.magic_code_expire_minutes),
    )
    magic_code.created_at = now
    magic_code.request_ip_hash = ip_hash
    await db.execute(update(MagicCode).where(MagicCode.email == email, MagicCode.used_at.is_(None)).values(used_at=now))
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
            detail="Could not send verification email. Please try again shortly.",
        ) from exc

    if not email_sent:
        await db.delete(magic_code)
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Verification email is temporarily unavailable. Please try again shortly.",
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

    await lock_auth_key(db, "email:" + email)
    code_result = await db.execute(
        select(MagicCode)
        .where(
            MagicCode.email == email,
            MagicCode.used_at.is_(None),
            MagicCode.expires_at > now,
        )
        .order_by(desc(MagicCode.created_at))
        .limit(1)
    )
    magic_code = code_result.scalar_one_or_none()

    if magic_code is None or magic_code.failed_attempts >= 5 or not verify_magic_code_hash(
        email, payload.code, magic_code.code_hash
    ):
        if magic_code is not None:
            magic_code.failed_attempts += 1
            if magic_code.failed_attempts >= 5:
                magic_code.used_at = now
            await db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification code",
        )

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


@router.post("/refresh", response_model=VerifyCodeResponse)
async def refresh_session(current_user: User = Depends(get_current_user)) -> VerifyCodeResponse:
    return VerifyCodeResponse(access_token=create_access_token(current_user.id, current_user.email),
                              user=UserResponse.from_orm_user(current_user))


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
