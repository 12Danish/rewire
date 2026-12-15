import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    email: Mapped[str] = mapped_column(
        String(320), unique=True, index=True, nullable=False
    )
    display_name: Mapped[str | None] = mapped_column(
        String(120), nullable=True
    )
    timezone_name: Mapped[str] = mapped_column(
        String(64), default="UTC", server_default="UTC", nullable=False
    )
    is_verified: Mapped[bool] = mapped_column(
        Boolean, default=False, nullable=False
    )
    is_lifetime_pro: Mapped[bool] = mapped_column(
        Boolean, default=False, nullable=False
    )
    clarity_points: Mapped[int] = mapped_column(
        Integer, default=0, nullable=False
    )
    streak_days: Mapped[int] = mapped_column(
        Integer, default=0, nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    diagnostic_profile: Mapped["DiagnosticProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    stage_attempts: Mapped[list["StageAttempt"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    payments: Mapped[list["Payment"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    best_performances: Mapped[list["UserExerciseBest"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    cognitive_snapshots: Mapped[list["CognitiveSnapshot"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    user_achievements: Mapped[list["UserAchievement"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class MagicCode(Base):
    __tablename__ = "magic_codes"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    email: Mapped[str] = mapped_column(
        String(320), index=True, nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, server_default=text("now()"), nullable=False
    )
    request_ip_hash: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    failed_attempts: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    code_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    used_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class DiagnosticProfile(Base):
    __tablename__ = "diagnostic_profiles"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    answers: Mapped[dict] = mapped_column(JSONB, nullable=False)
    baseline_score: Mapped[int] = mapped_column(Integer, nullable=False)
    weakest_pillar: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="diagnostic_profile")


class StageAttempt(Base):
    __tablename__ = "stage_attempts"
    __table_args__ = (
        Index(
            "ix_stage_attempts_user_idempotency",
            "user_id",
            "idempotency_key",
            unique=True,
            postgresql_where=text("idempotency_key IS NOT NULL"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    stage_number: Mapped[int] = mapped_column(Integer, nullable=False)
    exercise_id: Mapped[str | None] = mapped_column(
        String(64), index=True, nullable=True
    )
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    earned_stars: Mapped[int | None] = mapped_column(Integer, nullable=True)
    max_stars: Mapped[int] = mapped_column(
        Integer, default=3, server_default="3", nullable=False
    )
    difficulty: Mapped[str | None] = mapped_column(String(24), nullable=True)
    metadata_version: Mapped[int] = mapped_column(
        Integer, default=1, server_default="1", nullable=False
    )
    scoring_version: Mapped[int] = mapped_column(
        Integer, default=1, server_default="1", nullable=False
    )
    points_earned: Mapped[int] = mapped_column(Integer, nullable=False)
    cognitive_points_awarded: Mapped[float] = mapped_column(
        Float, default=0.0, server_default="0", nullable=False
    )
    idempotency_key: Mapped[str | None] = mapped_column(
        String(128), nullable=True
    )
    completion_status: Mapped[str] = mapped_column(
        String(24), default="completed", server_default="completed", nullable=False
    )
    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="stage_attempts")


class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    stripe_session_id: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False
    )
    amount_cents: Mapped[int] = mapped_column(
        Integer, default=2900, nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(32), default="pending", nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="payments")


class ExerciseMetadata(Base):
    __tablename__ = "exercise_metadata"

    exercise_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    chapter_id: Mapped[str] = mapped_column(String(64), nullable=False)
    stage_number: Mapped[int] = mapped_column(
        Integer, unique=True, index=True, nullable=False
    )
    difficulty: Mapped[str] = mapped_column(String(24), nullable=False)
    max_stars: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    base_cognitive_points: Mapped[int] = mapped_column(
        Integer, default=100, nullable=False
    )
    cognitive_weights: Mapped[dict] = mapped_column(JSONB, nullable=False)
    metadata_version: Mapped[int] = mapped_column(
        Integer, default=1, nullable=False
    )
    scoring_version: Mapped[int] = mapped_column(
        Integer, default=1, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class UserExerciseBest(Base):
    __tablename__ = "user_exercise_best"
    __table_args__ = (
        UniqueConstraint("user_id", "exercise_id", name="uq_user_exercise_best"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    exercise_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("exercise_metadata.exercise_id", ondelete="CASCADE"),
        nullable=False,
    )
    stage_number: Mapped[int] = mapped_column(Integer, nullable=False)
    best_score: Mapped[int] = mapped_column(Integer, nullable=False)
    best_stars: Mapped[int] = mapped_column(Integer, nullable=False)
    max_stars: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    best_training_points: Mapped[float] = mapped_column(
        Float, default=0.0, nullable=False
    )
    difficulty: Mapped[str] = mapped_column(String(24), nullable=False)
    metadata_version: Mapped[int] = mapped_column(
        Integer, default=1, nullable=False
    )
    scoring_version: Mapped[int] = mapped_column(
        Integer, default=1, nullable=False
    )
    first_completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    best_achieved_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="best_performances")


class CognitivePointLedger(Base):
    __tablename__ = "cognitive_point_ledger"
    __table_args__ = (
        Index("ix_cognitive_ledger_user_created", "user_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    attempt_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("stage_attempts.id", ondelete="SET NULL"),
        nullable=True,
    )
    exercise_id: Mapped[str] = mapped_column(String(64), nullable=False)
    dimension: Mapped[str] = mapped_column(String(32), nullable=False)
    points_delta: Mapped[float] = mapped_column(Float, nullable=False)
    scoring_version: Mapped[int] = mapped_column(
        Integer, default=1, nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class CognitiveSnapshot(Base):
    __tablename__ = "cognitive_snapshots"
    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "snapshot_type",
            "period_key",
            "scoring_version",
            name="uq_user_snapshot_period",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    snapshot_type: Mapped[str] = mapped_column(String(24), nullable=False)
    period_key: Mapped[str] = mapped_column(String(32), nullable=False)
    snapshot_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    scoring_version: Mapped[int] = mapped_column(
        Integer, default=1, nullable=False
    )
    scores: Mapped[dict] = mapped_column(JSONB, nullable=False)
    training_points: Mapped[dict] = mapped_column(JSONB, nullable=False)
    assessment_coverage: Mapped[dict] = mapped_column(JSONB, nullable=False)
    source: Mapped[str] = mapped_column(
        String(24), default="computed", nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="cognitive_snapshots")


class AchievementDefinition(Base):
    __tablename__ = "achievement_definitions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    description: Mapped[str] = mapped_column(String(255), nullable=False)
    condition_type: Mapped[str] = mapped_column(String(48), nullable=False)
    threshold: Mapped[int] = mapped_column(Integer, nullable=False)
    icon_key: Mapped[str] = mapped_column(String(48), nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False)
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)


class UserAchievement(Base):
    __tablename__ = "user_achievements"
    __table_args__ = (
        UniqueConstraint(
            "user_id", "achievement_id", name="uq_user_achievement"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    achievement_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("achievement_definitions.id", ondelete="CASCADE"),
        nullable=False,
    )
    unlocked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    progress_value: Mapped[int] = mapped_column(Integer, nullable=False)
    unlock_source: Mapped[str] = mapped_column(
        String(24), default="live", nullable=False
    )
    celebrated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    user: Mapped["User"] = relationship(back_populates="user_achievements")
