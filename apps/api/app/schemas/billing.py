from pydantic import BaseModel, Field


class CreateCheckoutPayload(BaseModel):
    return_url: str | None = Field(default=None, max_length=2048)


class CheckoutSessionResponse(BaseModel):
    session_id: str
    checkout_url: str


class ConfirmSessionPayload(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=255)


class BillingStatusResponse(BaseModel):
    is_lifetime_pro: bool
    payment_status: str | None = None
    amount_cents: int = 2900
