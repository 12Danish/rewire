from pydantic import BaseModel, Field


class DiagnosticSubmitPayload(BaseModel):
    ai_frequency: str = Field(..., description="daily_heavy | several_times | occasional | rarely")
    blank_page_friction: str = Field(..., description="always_prompt | usually_prompt | draft_first | independent")
    rustiest_skill: str = Field(..., description="focus | logic | synthesis")
    daily_goal: str = Field(..., description="5_min | 10_min | 15_min")


class DiagnosticProfileResponse(BaseModel):
    baseline_score: int
    weakest_pillar: str
    pillar_label: str
    summary: str
    answers: dict
