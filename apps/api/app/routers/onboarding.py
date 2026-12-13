from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.tables import DiagnosticProfile, User
from app.schemas.onboarding import (
    DiagnosticProfileResponse,
    DiagnosticSubmitPayload,
)

router = APIRouter(prefix="/onboarding", tags=["onboarding"])

PILLAR_META = {
    "focus": (
        "Focus & Signal Detection",
        "You catch yourself skimming AI outputs without questioning weak assumptions. Stage 1 sharpens your BS detector.",
    ),
    "logic": (
        "Structured Deduction",
        "Breaking messy constraints down step-by-step has gotten rusty. We'll rebuild your independent reasoning chain.",
    ),
    "synthesis": (
        "First-Principles Synthesis",
        "Turning raw ideas into an original point of view feels harder from a blank page. We'll reignite your creative edge.",
    ),
}


def _compute_baseline(payload: DiagnosticSubmitPayload) -> tuple[int, str]:
    score = 54

    freq_adjust = {
        "daily_heavy": -16,
        "several_times": -10,
        "occasional": -4,
        "rarely": +4,
    }
    blank_adjust = {
        "always_prompt": -10,
        "usually_prompt": -6,
        "draft_first": 0,
        "independent": +6,
    }

    score += freq_adjust.get(payload.ai_frequency, -8)
    score += blank_adjust.get(payload.blank_page_friction, -4)
    clamped = max(28, min(68, score))

    pillar = payload.rustiest_pillar if payload.rustiest_pillar in PILLAR_META else "focus"
    return clamped, pillar


@router.post("/diagnostic", response_model=DiagnosticProfileResponse)
async def submit_diagnostic(
    payload: DiagnosticSubmitPayload,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DiagnosticProfileResponse:
    baseline_score, weakest_pillar = _compute_baseline(payload)
    answers_dict = payload.model_dump()

    result = await db.execute(
        select(DiagnosticProfile).where(DiagnosticProfile.user_id == current_user.id)
    )
    existing = result.scalar_one_or_none()

    if existing is None:
        profile = DiagnosticProfile(
            user_id=current_user.id,
            answers=answers_dict,
            baseline_score=baseline_score,
            weakest_pillar=weakest_pillar,
        )
        db.add(profile)
    else:
        existing.answers = answers_dict
        existing.baseline_score = baseline_score
        existing.weakest_pillar = weakest_pillar
        profile = existing

    await db.commit()
    await db.refresh(profile)

    pillar_label, summary = PILLAR_META.get(
        profile.weakest_pillar, PILLAR_META["focus"]
    )
    return DiagnosticProfileResponse(
        baseline_score=profile.baseline_score,
        weakest_pillar=profile.weakest_pillar,
        pillar_label=pillar_label,
        summary=summary,
        answers=profile.answers,
    )


@router.get("/diagnostic", response_model=DiagnosticProfileResponse | None)
async def get_diagnostic(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> DiagnosticProfileResponse | None:
    result = await db.execute(
        select(DiagnosticProfile).where(DiagnosticProfile.user_id == current_user.id)
    )
    profile = result.scalar_one_or_none()
    if profile is None:
        return None

    pillar_label, summary = PILLAR_META.get(
        profile.weakest_pillar, PILLAR_META["focus"]
    )
    return DiagnosticProfileResponse(
        baseline_score=profile.baseline_score,
        weakest_pillar=profile.weakest_pillar,
        pillar_label=pillar_label,
        summary=summary,
        answers=profile.answers,
    )
