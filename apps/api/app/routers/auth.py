from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.database import get_db
from app.core.email import send_magic_code_email
from app.core.security import (
    create_access_token,
    generate_magic_code,
    get_current_user,
    hash_magic_code,
    normalize_email,
    verify_magic_code_hash,
)
from app.models.tables import MagicCode, User
from app.schemas.auth import (
    RequestCodePayload,
    RequestCodeResponse,
    UserResponse,
    VerifyCodePayload,
    VerifyCodeResponse,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/request-code", response_model=RequestCodeResponse)
async def request_code(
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

    # First-time or unverified user: create user row if needed & issue a 6-digit code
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
    db.add(magic_code)
    await db.commit()

    try:
        email_sent = await send_magic_code_email(email, code)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    dev_code = code if (not email_sent and settings.app_env == "development") else None
    return RequestCodeResponse(
        requires_code=True,
        email_sent=email_sent,
        dev_code=dev_code,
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

    if magic_code is None or not verify_magic_code_hash(
        email, payload.code, magic_code.code_hash
    ):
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


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.from_orm_user(current_user)
