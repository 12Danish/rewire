import asyncio
import html
import json
import re
import urllib.parse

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


def _require_stripe_key() -> None:
    if not settings.stripe_secret_key or settings.stripe_secret_key.startswith(
        "sk_test_replace"
    ):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Checkout is temporarily unavailable. Please try again shortly.",
        )


def _resolve_public_base_url(request: Request) -> str:
    # Never build payment links from untrusted forwarded-host headers.
    if settings.app_env != "development":
        return settings.frontend_url.rstrip("/")
    forwarded = request.headers.get("x-forwarded-host", "")
    try:
        tunnel = urllib.parse.urlsplit("https://" + forwarded)
        if (tunnel.hostname and tunnel.hostname.endswith((".lhr.life", ".ngrok-free.app", ".ngrok.io"))
                and not tunnel.username and not tunnel.password and not tunnel.path
                and not tunnel.query and not tunnel.fragment and tunnel.port is None):
            return "https://" + tunnel.netloc
    except ValueError:
        pass
    return str(request.base_url).rstrip("/")


def _is_own_expo_tunnel(hostname: str | None) -> bool:
    """Our own Expo Go test address, e.g. c-<owner>-abc123.on.expo.app."""
    owner = re.escape(settings.expo_owner)
    return bool(
        owner and re.fullmatch(rf"c-{owner}-[a-z0-9-]+\.on\.expo\.app", hostname or "")
    )


def safe_return_url(value: str | None) -> str:
    fallback = "rewire://paywall"
    if not value or any(ord(c) < 32 for c in value) or "\\" in value:
        return fallback
    try:
        parsed = urllib.parse.urlsplit(value)
        allowed = urllib.parse.urlsplit(settings.frontend_url)
        if parsed.username or parsed.password:
            return fallback
        if parsed.scheme == "rewire" and ((parsed.netloc == "paywall" and parsed.path in {"", "/"}) or (not parsed.netloc and parsed.path == "/paywall")):
            return value
        if parsed.scheme in {"exp", "exps"} and parsed.hostname and (
            settings.app_env == "development" or _is_own_expo_tunnel(parsed.hostname)
        ):
            return value
        if parsed.scheme in {"http", "https"} and (parsed.scheme, parsed.hostname, parsed.port) == (allowed.scheme, allowed.hostname, allowed.port):
            return value
    except ValueError:
        pass
    return fallback


async def _mark_session_paid(db: AsyncSession, session) -> bool:
    payment = await db.scalar(select(Payment).where(Payment.stripe_session_id == session.id).with_for_update())
    if payment is None:
        # Stripe can deliver before the checkout transaction commits: let it retry.
        raise HTTPException(status_code=409, detail="Payment is not available yet. Please retry.")
    metadata = session.get("metadata") or {}
    if (session.get("payment_status") != "paid" or session.get("mode") != "payment"
        or metadata.get("user_id") != str(payment.user_id)
        or session.get("amount_total") != payment.amount_cents
        or session.get("currency") != "usd"):
        raise HTTPException(status_code=400, detail="Payment details do not match this purchase.")
    user = await db.scalar(select(User).where(User.id == payment.user_id))
    if user is None:
        raise HTTPException(status_code=404, detail="Account not found.")
    payment.status = "paid"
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
    app_return = safe_return_url(payload.return_url if payload else None)
    encoded_return = urllib.parse.quote(app_return, safe="")

    try:
        session = await asyncio.to_thread(stripe.checkout.Session.create,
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
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Checkout is temporarily unavailable. Please try again shortly.",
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
        session = await asyncio.to_thread(stripe.checkout.Session.retrieve, payload.session_id, api_key=settings.stripe_secret_key)
    except stripe.StripeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not verify payment. Please try again shortly.",
        ) from exc

    if (session.get("metadata") or {}).get("user_id") != str(current_user.id):
        raise HTTPException(status_code=403, detail="This payment belongs to another account.")

    if session.payment_status == "paid":
        await _mark_session_paid(db, session)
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

    if not settings.stripe_webhook_secret or settings.stripe_webhook_secret.startswith("whsec_replace"):
        raise HTTPException(status_code=503, detail="Payment notifications are not configured.")
    if not sig_header:
        raise HTTPException(status_code=400, detail="Missing payment notification signature.")
    try:
        event = stripe.Webhook.construct_event(payload_bytes, sig_header, settings.stripe_webhook_secret)
    except (ValueError, stripe.SignatureVerificationError) as exc:
        raise HTTPException(status_code=400, detail="Invalid payment notification signature.") from exc
    if event.get("type") in {"checkout.session.completed", "checkout.session.async_payment_succeeded"}:
        session = event["data"]["object"]
        if session.get("payment_status") == "paid":
            await _mark_session_paid(db, session)

    return {"received": "true"}


@router.get("/checkout-return", include_in_schema=False)
async def checkout_return_page(
    status: str = "success",
    session_id: str | None = None,
    return_url: str = "rewire://paywall",
    db: AsyncSession = Depends(get_db),
):
    return_url = safe_return_url(return_url)
    status = "success" if status == "success" else "cancelled"
    unlocked = False
    if status == "success" and session_id and settings.stripe_secret_key:
        try:
            session = await asyncio.to_thread(stripe.checkout.Session.retrieve, session_id, api_key=settings.stripe_secret_key)
            if session.payment_status == "paid":
                unlocked = await _mark_session_paid(db, session)
        except (stripe.StripeError, HTTPException):
            unlocked = False

    sep = "&" if "?" in return_url else "?"
    target = f"{return_url}{sep}checkout={status}"
    if session_id:
        target += "&session_id=" + urllib.parse.quote(session_id, safe="")
    if return_url.startswith(("http://", "https://")):
        return RedirectResponse(url=target, status_code=302)

    # The app is reopened from a page rather than a bare redirect: browsers may block
    # an automatic jump into an app, and the button then still gets people back.
    if status == "success":
        headline = (
            "Lifetime Pro unlocked."
            if unlocked
            else "Payment received. Return to rewire."
        )
        body = "Taking you back to <strong>rewire.</strong> If nothing happens, tap the button below. Stages 3+ and unlimited daily workouts are unlocked for life."
        badge_bg = "#287A50"
        badge_text = "PAID · $29 LIFETIME"
    else:
        headline = "Checkout cancelled."
        body = "No charge was made. Switch back to the <strong>rewire.</strong> app whenever you're ready."
        badge_bg = "#53534D"
        badge_text = "CANCELLED"

    return_script = json.dumps(target).replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    page_html = f"""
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
          <a id="return-btn" href="{html.escape(target, quote=True)}" style="display:block;text-align:center;background:#243BC5;color:#FFFFFF;text-decoration:none;font-weight:700;padding:15px 20px;border-radius:12px;font-size:16px;">
            Return to rewire.
          </a>
        </div>
        <script>
          window.location.href = {return_script};
        </script>
      </body>
    </html>
    """
    return HTMLResponse(content=page_html)
