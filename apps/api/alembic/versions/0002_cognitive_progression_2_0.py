"""cognitive progression 2.0 schema

Revision ID: 0002_cognitive_progression_2_0
Revises: 0001_initial_schema
Create Date: 2026-12-14
"""
from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0002_cognitive_progression_2_0"
down_revision: str | None = "0001_initial_schema"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Additive columns on users
    op.add_column("users", sa.Column("display_name", sa.String(length=120), nullable=True))
    op.add_column(
        "users",
        sa.Column("timezone_name", sa.String(length=64), server_default="UTC", nullable=False),
    )

    # Additive columns + idempotency partial unique index on stage_attempts
    op.add_column("stage_attempts", sa.Column("exercise_id", sa.String(length=64), nullable=True))
    op.add_column("stage_attempts", sa.Column("earned_stars", sa.Integer(), nullable=True))
    op.add_column(
        "stage_attempts",
        sa.Column("max_stars", sa.Integer(), server_default="3", nullable=False),
    )
    op.add_column("stage_attempts", sa.Column("difficulty", sa.String(length=24), nullable=True))
    op.add_column(
        "stage_attempts",
        sa.Column("metadata_version", sa.Integer(), server_default="1", nullable=False),
    )
    op.add_column(
        "stage_attempts",
        sa.Column("scoring_version", sa.Integer(), server_default="1", nullable=False),
    )
    op.add_column(
        "stage_attempts",
        sa.Column("cognitive_points_awarded", sa.Float(), server_default="0", nullable=False),
    )
    op.add_column("stage_attempts", sa.Column("idempotency_key", sa.String(length=128), nullable=True))
    op.add_column(
        "stage_attempts",
        sa.Column(
            "completion_status",
            sa.String(length=24),
            server_default="completed",
            nullable=False,
        ),
    )
    op.create_index("ix_stage_attempts_exercise_id", "stage_attempts", ["exercise_id"], unique=False)
    op.create_index(
        "ix_stage_attempts_user_idempotency",
        "stage_attempts",
        ["user_id", "idempotency_key"],
        unique=True,
        postgresql_where=sa.text("idempotency_key IS NOT NULL"),
    )

    # New Cognitive Progression 2.0 tables
    op.create_table(
        "exercise_metadata",
        sa.Column("exercise_id", sa.String(length=64), primary_key=True),
        sa.Column("chapter_id", sa.String(length=64), nullable=False),
        sa.Column("stage_number", sa.Integer(), nullable=False, unique=True),
        sa.Column("difficulty", sa.String(length=24), nullable=False),
        sa.Column("max_stars", sa.Integer(), nullable=False, server_default="3"),
        sa.Column("base_cognitive_points", sa.Integer(), nullable=False, server_default="100"),
        sa.Column("cognitive_weights", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("metadata_version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("scoring_version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index(
        "ix_exercise_metadata_stage_number",
        "exercise_metadata",
        ["stage_number"],
        unique=True,
    )

    op.create_table(
        "user_exercise_best",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "exercise_id",
            sa.String(length=64),
            sa.ForeignKey("exercise_metadata.exercise_id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("stage_number", sa.Integer(), nullable=False),
        sa.Column("best_score", sa.Integer(), nullable=False),
        sa.Column("best_stars", sa.Integer(), nullable=False),
        sa.Column("max_stars", sa.Integer(), nullable=False, server_default="3"),
        sa.Column("best_training_points", sa.Float(), nullable=False, server_default="0"),
        sa.Column("difficulty", sa.String(length=24), nullable=False),
        sa.Column("metadata_version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("scoring_version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("first_completed_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("best_achieved_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "exercise_id", name="uq_user_exercise_best"),
    )
    op.create_index("ix_user_exercise_best_user_id", "user_exercise_best", ["user_id"], unique=False)

    op.create_table(
        "cognitive_point_ledger",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "attempt_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("stage_attempts.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("exercise_id", sa.String(length=64), nullable=False),
        sa.Column("dimension", sa.String(length=32), nullable=False),
        sa.Column("points_delta", sa.Float(), nullable=False),
        sa.Column("scoring_version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_cognitive_point_ledger_user_id", "cognitive_point_ledger", ["user_id"], unique=False)
    op.create_index(
        "ix_cognitive_ledger_user_created",
        "cognitive_point_ledger",
        ["user_id", "created_at"],
        unique=False,
    )

    op.create_table(
        "cognitive_snapshots",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("snapshot_type", sa.String(length=24), nullable=False),
        sa.Column("period_key", sa.String(length=32), nullable=False),
        sa.Column("snapshot_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("scoring_version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("scores", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("training_points", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("assessment_coverage", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("source", sa.String(length=24), nullable=False, server_default="computed"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint(
            "user_id",
            "snapshot_type",
            "period_key",
            "scoring_version",
            name="uq_user_snapshot_period",
        ),
    )
    op.create_index("ix_cognitive_snapshots_user_id", "cognitive_snapshots", ["user_id"], unique=False)

    op.create_table(
        "achievement_definitions",
        sa.Column("id", sa.String(length=64), primary_key=True),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("description", sa.String(length=255), nullable=False),
        sa.Column("condition_type", sa.String(length=48), nullable=False),
        sa.Column("threshold", sa.Integer(), nullable=False),
        sa.Column("icon_key", sa.String(length=48), nullable=False),
        sa.Column("display_order", sa.Integer(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
    )

    op.create_table(
        "user_achievements",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "achievement_id",
            sa.String(length=64),
            sa.ForeignKey("achievement_definitions.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("unlocked_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("progress_value", sa.Integer(), nullable=False),
        sa.Column("unlock_source", sa.String(length=24), nullable=False, server_default="live"),
        sa.Column("celebrated_at", sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint("user_id", "achievement_id", name="uq_user_achievement"),
    )
    op.create_index("ix_user_achievements_user_id", "user_achievements", ["user_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_user_achievements_user_id", table_name="user_achievements")
    op.drop_table("user_achievements")
    op.drop_table("achievement_definitions")
    op.drop_index("ix_cognitive_snapshots_user_id", table_name="cognitive_snapshots")
    op.drop_table("cognitive_snapshots")
    op.drop_index("ix_cognitive_ledger_user_created", table_name="cognitive_point_ledger")
    op.drop_index("ix_cognitive_point_ledger_user_id", table_name="cognitive_point_ledger")
    op.drop_table("cognitive_point_ledger")
    op.drop_index("ix_user_exercise_best_user_id", table_name="user_exercise_best")
    op.drop_table("user_exercise_best")
    op.drop_index("ix_exercise_metadata_stage_number", table_name="exercise_metadata")
    op.drop_table("exercise_metadata")

    op.drop_index("ix_stage_attempts_user_idempotency", table_name="stage_attempts")
    op.drop_index("ix_stage_attempts_exercise_id", table_name="stage_attempts")
    op.drop_column("stage_attempts", "completion_status")
    op.drop_column("stage_attempts", "idempotency_key")
    op.drop_column("stage_attempts", "cognitive_points_awarded")
    op.drop_column("stage_attempts", "scoring_version")
    op.drop_column("stage_attempts", "metadata_version")
    op.drop_column("stage_attempts", "difficulty")
    op.drop_column("stage_attempts", "max_stars")
    op.drop_column("stage_attempts", "earned_stars")
    op.drop_column("stage_attempts", "exercise_id")

    op.drop_column("users", "timezone_name")
    op.drop_column("users", "display_name")
