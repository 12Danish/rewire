from pydantic import BaseModel


class CheckoutSessionResponse(BaseModel):
    session_id: str
    checkout_url: str


class ConfirmSessionPayload(BaseModel):
    session_id: str


class BillingStatusResponse(BaseModel):
    is_lifetime_pro: bool
    payment_status: str | None = None
    amount_cents: int = 2900
