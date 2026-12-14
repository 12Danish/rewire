import uuid

from pydantic import BaseModel, EmailStr, Field


class RequestCodePayload(BaseModel):
    email: EmailStr


class VerifyCodePayload(BaseModel):
    email: EmailStr
    code: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")


class UpdateProfilePayload(BaseModel):
    display_name: str | None = Field(default=None, min_length=1, max_length=80)
    timezone_name: str | None = Field(default=None, min_length=1, max_length=64)


class UserResponse(BaseModel):
    id: uuid.UUID
    email: str
    display_name: str
    timezone_name: str = "UTC"
    is_verified: bool
    is_lifetime_pro: bool
    clarity_points: int
    streak_days: int
    has_completed_diagnostic: bool

    @classmethod
    def from_orm_user(cls, user, streak_override: int | None = None) -> "UserResponse":
        raw_name = getattr(user, "display_name", None)
        fallback_name = user.email.split("@")[0] if user.email else "Thinker"
        return cls(
            id=user.id,
            email=user.email,
            display_name=(raw_name.strip() if raw_name and raw_name.strip() else fallback_name),
            timezone_name=getattr(user, "timezone_name", "UTC") or "UTC",
            is_verified=user.is_verified,
            is_lifetime_pro=user.is_lifetime_pro,
            clarity_points=user.clarity_points,
            streak_days=streak_override if streak_override is not None else user.streak_days,
            has_completed_diagnostic=user.diagnostic_profile is not None,
        )


class RequestCodeResponse(BaseModel):
    requires_code: bool
    email_sent: bool = False
    access_token: str | None = None
    user: UserResponse | None = None
    dev_code: str | None = None


class VerifyCodeResponse(BaseModel):
    access_token: str
    user: UserResponse
