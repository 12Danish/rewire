import asyncio
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import logging
import smtplib

import httpx

from app.core.config import settings

logger = logging.getLogger("rewire.email")

RESEND_API_URL = "https://api.resend.com/emails"


def _build_magic_code_html(code: str) -> str:
    return f"""
    <div style="background-color:#F5F0E6;padding:36px 20px;font-family:Arial,Helvetica,sans-serif;color:#171717;">
      <div style="max-width:440px;margin:0 auto;background-color:#FAF7EF;border:1px solid #D8D3C8;border-radius:16px;padding:32px;">
        <div style="font-size:32px;font-weight:700;letter-spacing:-0.05em;line-height:1;margin-bottom:24px;color:#171717;">
          rewire.
        </div>
        <h1 style="font-size:20px;font-weight:700;margin:0 0 12px 0;color:#171717;">
          Your one-time verification code
        </h1>
        <p style="font-size:15px;line-height:1.5;color:#53534D;margin:0 0 24px 0;">
          Enter this 6-digit code in the app to verify your email. You will only need to do this once.
        </p>
        <div style="background-color:#F5F0E6;border:2px solid #243BC5;border-radius:12px;padding:18px;text-align:center;margin-bottom:24px;">
          <span style="font-size:34px;font-weight:700;letter-spacing:8px;color:#243BC5;">
            {code}
          </span>
        </div>
        <p style="font-size:13px;line-height:1.4;color:#77776F;margin:0;">
          This code expires in {settings.magic_code_expire_minutes} minutes. If you did not request it, you can ignore this email.
        </p>
      </div>
    </div>
    """


def _send_via_smtp_sync(to_email: str, code: str) -> None:
    msg = MIMEMultipart("alternative")
    from_addr = (
        f"rewire. <{settings.smtp_user}>"
        if "onboarding@resend.dev" in settings.email_from or not settings.email_from
        else settings.email_from
    )
    msg["Subject"] = f"{code} is your rewire. verification code"
    msg["From"] = from_addr
    msg["To"] = to_email

    plain = (
        f"Your rewire. one-time verification code is: {code}\n\n"
        f"This code expires in {settings.magic_code_expire_minutes} minutes."
    )
    msg.attach(MIMEText(plain, "plain", "utf-8"))
    msg.attach(MIMEText(_build_magic_code_html(code), "html", "utf-8"))

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=12) as server:
        if settings.smtp_use_tls:
            server.starttls()
        server.login(settings.smtp_user, settings.smtp_password)
        server.sendmail(settings.smtp_user, [to_email], msg.as_string())


async def send_magic_code_email(to_email: str, code: str) -> bool:
    """
    Send a 6-digit verification code to any recipient email address.

    Delivery priority:
    1. SMTP (e.g., Gmail App Password — free, up to 500 emails/day to ANY recipient, no domain required).
    2. Resend API (works for any recipient with a verified domain, or account owner on onboarding@resend.dev).
    3. Graceful dev fallback: logs the code and returns False so the verify screen can still complete
       signup without throwing a 502 error when Resend's sandbox blocks a third-party address.
    """
    # 1. SMTP (sends real emails to ANY address)
    if settings.smtp_user and settings.smtp_password:
        try:
            await asyncio.to_thread(_send_via_smtp_sync, to_email, code)
            logger.info("Sent verification code via SMTP to %s", to_email)
            return True
        except Exception as exc:
            logger.error("SMTP send failed for %s: %s", to_email, exc)
            if settings.app_env != "development":
                raise RuntimeError(
                    "Failed to send verification email via SMTP. Check SMTP credentials."
                ) from exc
            print(f"\n[rewire.] SMTP fallback code for {to_email}: {code}\n", flush=True)
            return False

    # 2. Resend API
    if settings.resend_api_key:
        payload = {
            "from": settings.email_from,
            "to": [to_email],
            "subject": f"{code} is your rewire. verification code",
            "html": _build_magic_code_html(code),
        }

        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                RESEND_API_URL,
                headers={
                    "Authorization": f"Bearer {settings.resend_api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            if response.status_code < 400:
                return True

            logger.warning(
                "Resend API rejected delivery to %s (%s): %s",
                to_email,
                response.status_code,
                response.text,
            )
            # In dev/demo mode, fall back gracefully when Resend sandbox blocks non-owner emails (403)
            if settings.app_env == "development":
                print(
                    f"\n[rewire.] Resend sandbox fallback code for {to_email}: {code}\n",
                    flush=True,
                )
                return False

            raise RuntimeError(
                f"Failed to send verification email via Resend ({response.status_code}). "
                "Verify a sending domain in Resend or configure SMTP_USER/SMTP_PASSWORD."
            )

    # 3. Local dev fallback (no email provider configured)
    logger.warning(
        "[DEV EMAIL FALLBACK] No SMTP or RESEND_API_KEY configured. Magic code for %s is: %s",
        to_email,
        code,
    )
    print(f"\n[rewire.] Magic code for {to_email}: {code}\n", flush=True)
    return False
