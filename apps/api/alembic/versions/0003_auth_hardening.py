"""Persistent OTP abuse protection.

Revision ID: 0003_auth_hardening
Revises: 0002_cognitive_progression_2_0
"""
from alembic import op
import sqlalchemy as sa

revision = "0003_auth_hardening"
down_revision = "0002_cognitive_progression_2_0"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("magic_codes", sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False))
    op.add_column("magic_codes", sa.Column("request_ip_hash", sa.String(64), nullable=True))
    op.add_column("magic_codes", sa.Column("failed_attempts", sa.Integer(), server_default="0", nullable=False))
    op.create_index("ix_magic_codes_request_ip_hash", "magic_codes", ["request_ip_hash"])


def downgrade():
    op.drop_index("ix_magic_codes_request_ip_hash", table_name="magic_codes")
    for name in ("failed_attempts", "request_ip_hash", "created_at"):
        op.drop_column("magic_codes", name)
