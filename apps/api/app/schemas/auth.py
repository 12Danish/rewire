import uuid

from pydantic import BaseModel, EmailStr, Field


class RequestCodePayload(BaseModel):
    email: EmailStr


class VerifyCodePayload(BaseModel):
    email: EmailStr
    code: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")


class UserResponse(BaseModel):
    id: uuid.UUID
    email: str
    is_verified: bool
    is_lifetime_pro: bool
    clarity_points: int
    streak_days: int
    has_completed_diagnostic: bool

    @classmethod
    def from_orm_user(cls, user) -> "UserResponse":
        return cls(
            id=user.id,
            email=user.email,
            is_verified=user.is_verified,
            is_lifetime_pro=user.is_lifetime_pro,
            clarity_points=user.clarity_points,
            streak_days=user.streak_days,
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
