import asyncio
import html
import json
import logging
import urllib.parse
import uuid

import stripe
from fastapi import APIRouter, Body, Depends, HTTPException, Request, status
from fastapi.responses import HTMLResponse, RedirectResponse
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.tables import Payment, User
from app.schemas.billing import (
    BillingStatusResponse,
    CheckoutSessionResponse,
    ConfirmSessionPayload,
    CreateCheckoutPayload,
)

router = APIRouter(prefix="/billing", tags=["billing"])
logger = logging.getLogger("rewire.billing")

DEFAULT_RETURN_URL = "rewire://paywall"
# The installed app, and Expo Go over LAN (exp) or tunnel (exps)
APP_RETURN_SCHEMES = {"rewire", "exp", "exps"}


def _safe_return_url(raw: str | None) -> str:
    """Allow only the app, the configured frontend, or localhost."""
    if not raw or any(ord(ch) <= 32 for ch in raw):
        return DEFAULT_RETURN_URL
    try:
        parsed = urllib.parse.urlsplit(raw)
        frontend = urllib.parse.urlsplit(settings.frontend_url)
        if parsed.scheme in APP_RETURN_SCHEMES:
            return raw
        if parsed.scheme == "http" and parsed.hostname == "localhost":
            return raw
        if frontend.netloc and (parsed.scheme, parsed.netloc) == (
            frontend.scheme,
            frontend.netloc,
        ):
            return raw
    except ValueError:
        pass
    return DEFAULT_RETURN_URL


def _session_user_id(session) -> uuid.UUID | None:
    try:
        return uuid.UUID((session.get("metadata") or {}).get("user_id") or "")
    except ValueError:
        return None


def _require_stripe_key() -> None:
    if not settings.stripe_secret_key or settings.stripe_secret_key.startswith(
        "sk_test_replace"
    ):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Checkout is temporarily unavailable. Please try again later.",
        )


def _resolve_public_base_url(request: Request) -> str:
    forwarded_proto = request.headers.get("x-forwarded-proto")
    forwarded_host = request.headers.get("x-forwarded-host")
    if forwarded_host:
        proto = forwarded_proto or "https"
        return f"{proto}://{forwarded_host}".rstrip("/")
    return str(request.base_url).rstrip("/")


async def _mark_session_paid(
    db: AsyncSession, session_id: str, user_id_fallback: uuid.UUID | None = None
) -> bool:
    payment_res = await db.execute(
        select(Payment).where(Payment.stripe_session_id == session_id)
    )
    payment = payment_res.scalar_one_or_none()

    target_user_id = payment.user_id if payment else user_id_fallback
    if payment is not None:
        payment.status = "paid"

    if target_user_id is None:
        return False

    user_res = await db.execute(select(User).where(User.id == target_user_id))
    user = user_res.scalar_one_or_none()
    if user is None:
        return False

    user.is_lifetime_pro = True
    await db.commit()
    return True


@router.post("/checkout-session", response_model=CheckoutSessionResponse)
async def create_checkout_session(
    request: Request,
    payload: CreateCheckoutPayload | None = Body(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CheckoutSessionResponse:
    if current_user.is_lifetime_pro:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Lifetime Pro is already unlocked on this account.",
        )

    _require_stripe_key()
    base_url = _resolve_public_base_url(request)
    app_return = _safe_return_url(payload.return_url if payload else None)
    encoded_return = urllib.parse.quote(app_return, safe="")

    try:
        # The Stripe SDK is synchronous: keep it off the event loop
        session = await asyncio.to_thread(
            stripe.checkout.Session.create,
            api_key=settings.stripe_secret_key,
            mode="payment",
            customer_email=current_user.email,
            line_items=[
                {
                    "price_data": {
                        "currency": "usd",
                        "unit_amount": settings.stripe_lifetime_price_cents,
                        "product_data": {
                            "name": "rewire. Lifetime Pro",
                            "description": "Pay once. Think for life. Unlimited daily cognitive workouts & all future stages.",
                        },
                    },
                    "quantity": 1,
                }
            ],
            metadata={"user_id": str(current_user.id)},
            success_url=f"{base_url}/billing/checkout-return?status=success&session_id={{CHECKOUT_SESSION_ID}}&return_url={encoded_return}",
            cancel_url=f"{base_url}/billing/checkout-return?status=cancelled&return_url={encoded_return}",
        )
    except stripe.StripeError as exc:
        logger.error("Stripe checkout failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not start checkout. Please try again in a moment.",
        ) from exc

    payment = Payment(
        user_id=current_user.id,
        stripe_session_id=session.id,
        amount_cents=settings.stripe_lifetime_price_cents,
        status="pending",
    )
    db.add(payment)
    await db.commit()

    return CheckoutSessionResponse(
        session_id=session.id,
        checkout_url=session.url or "",
    )


@router.post("/confirm-session", response_model=BillingStatusResponse)
async def confirm_checkout_session(
    payload: ConfirmSessionPayload,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BillingStatusResponse:
    if current_user.is_lifetime_pro:
        return BillingStatusResponse(
            is_lifetime_pro=True,
            payment_status="paid",
            amount_cents=settings.stripe_lifetime_price_cents,
        )

    _require_stripe_key()
    try:
        session = await asyncio.to_thread(
            stripe.checkout.Session.retrieve,
            payload.session_id,
            api_key=settings.stripe_secret_key,
        )
    except stripe.StripeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not verify this payment. Please try again in a moment.",
        ) from exc

    if _session_user_id(session) != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This payment belongs to a different account.",
        )

    if session.payment_status == "paid":
        await _mark_session_paid(db, session.id, current_user.id)
        return BillingStatusResponse(
            is_lifetime_pro=True,
            payment_status="paid",
            amount_cents=settings.stripe_lifetime_price_cents,
        )

    return BillingStatusResponse(
        is_lifetime_pro=False,
        payment_status=session.payment_status or "unpaid",
        amount_cents=settings.stripe_lifetime_price_cents,
    )


@router.get("/status", response_model=BillingStatusResponse)
async def get_billing_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BillingStatusResponse:
    payment_res = await db.execute(
        select(Payment)
        .where(Payment.user_id == current_user.id)
        .order_by(desc(Payment.created_at))
        .limit(1)
    )
    latest = payment_res.scalar_one_or_none()
    return BillingStatusResponse(
        is_lifetime_pro=current_user.is_lifetime_pro,
        payment_status=latest.status if latest else None,
        amount_cents=settings.stripe_lifetime_price_cents,
    )


@router.post("/webhook", include_in_schema=False)
async def stripe_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    payload_bytes = await request.body()
    sig_header = request.headers.get("stripe-signature")
    secret = settings.stripe_webhook_secret

    # Anyone can call this URL, so an event is only trusted with a valid signature
    if not secret or secret.startswith("whsec_replace"):
        logger.error("Webhook rejected: STRIPE_WEBHOOK_SECRET is not configured")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid webhook signature",
        )
    try:
        event = stripe.Webhook.construct_event(
            payload_bytes, sig_header or "", secret
        )
    except (ValueError, stripe.SignatureVerificationError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid webhook signature",
        ) from exc

    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        if session.get("id") and session.get("payment_status") == "paid":
            await _mark_session_paid(db, session["id"], _session_user_id(session))

    return {"received": "true"}


@router.get("/checkout-return", include_in_schema=False)
async def checkout_return_page(
    status: str = "success",
    session_id: str | None = None,
    return_url: str = "rewire://paywall",
    db: AsyncSession = Depends(get_db),
):
    status = "success" if status == "success" else "cancelled"
    return_url = _safe_return_url(return_url)

    unlocked = False
    if status == "success" and session_id and settings.stripe_secret_key:
        try:
            session = await asyncio.to_thread(
                stripe.checkout.Session.retrieve,
                session_id,
                api_key=settings.stripe_secret_key,
            )
            if session.payment_status == "paid":
                unlocked = await _mark_session_paid(
                    db, session.id, _session_user_id(session)
                )
        except Exception as exc:
            # The app confirms the session itself when it regains focus
            logger.warning("Checkout return not confirmed: %s", type(exc).__name__)

    # HTTP 302 redirect back to Expo's return_url lets expo-web-browser
    # (Chrome Custom Tabs / ASWebAuthenticationSession) auto-close seamlessly!
    if not return_url.startswith("https://"):
        sep = "&" if "?" in return_url else "?"
        target = f"{return_url}{sep}checkout={status}"
        if session_id:
            target += f"&session_id={urllib.parse.quote(session_id, safe='')}"
        return RedirectResponse(url=target, status_code=302)

    if status == "success":
        headline = (
            "Lifetime Pro unlocked."
            if unlocked
            else "Payment received. Return to rewire."
        )
        body = "Switch back to the <strong>rewire.</strong> app now. Stages 3+ and unlimited daily workouts are unlocked for life."
        badge_bg = "#287A50"
        badge_text = "PAID · $29 LIFETIME"
    else:
        headline = "Checkout cancelled."
        body = "No charge was made. Switch back to the <strong>rewire.</strong> app whenever you're ready."
        badge_bg = "#53534D"
        badge_text = "CANCELLED"

    # "<" is escaped so the value can never close the script tag
    js_return_url = json.dumps(return_url).replace("<", "\\u003c")
    page = f"""
    <!doctype html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>rewire. Checkout</title>
      </head>
      <body style="margin:0;background:#F5F0E6;font-family:Arial,Helvetica,sans-serif;color:#171717;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;">
        <div style="max-width:420px;width:100%;background:#FAF7EF;border:1.5px solid #D8D3C8;border-radius:16px;padding:32px;box-sizing:border-box;">
          <div style="font-size:32px;font-weight:700;letter-spacing:-0.05em;margin-bottom:20px;">rewire.</div>
          <div style="display:inline-block;background:{badge_bg};color:#FFFFFF;font-size:12px;font-weight:700;padding:6px 12px;border-radius:999px;letter-spacing:0.5px;margin-bottom:16px;">
            {badge_text}
          </div>
          <h1 style="font-size:26px;margin:0 0 12px 0;line-height:1.2;">{headline}</h1>
          <p style="font-size:16px;line-height:1.5;color:#53534D;margin:0 0 24px 0;">{body}</p>
          <a id="return-btn" href="{html.escape(return_url, quote=True)}" style="display:block;text-align:center;background:#243BC5;color:#FFFFFF;text-decoration:none;font-weight:700;padding:15px 20px;border-radius:12px;font-size:16px;">
            Return to rewire.
          </a>
        </div>
        <script>
          setTimeout(function () {{
            window.location.href = {js_return_url};
          }}, 600);
        </script>
      </body>
    </html>
    """
    return HTMLResponse(content=page)
