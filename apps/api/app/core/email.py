import asyncio
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import parseaddr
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
          Enter this 6-digit code in the app to verify your email. Your device will keep you signed in after verification.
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
    smtp_user = settings.smtp_user.strip()
    # Google App Passwords are often pasted with spaces ("abcd efgh ijkl mnop")
    smtp_password = settings.smtp_password.replace(" ", "").strip()

    msg = MIMEMultipart("alternative")
    from_addr = (
        f"rewire. <{smtp_user}>"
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

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
        if settings.smtp_use_tls:
            server.starttls()
        server.login(smtp_user, smtp_password)
        # With relays such as Brevo the login is not the sender's address
        sender = parseaddr(from_addr)[1] or smtp_user
        server.sendmail(sender, [to_email], msg.as_string())


async def send_magic_code_email(to_email: str, code: str) -> bool:
    """
    Send a 6-digit verification code via real email delivery.

    Delivery priority:
    1. Gmail / SMTP (free up to 500 emails/day to ANY email address, no custom domain needed).
    2. Resend API (requires verified custom domain for third-party recipients).
    """
    # 1. SMTP (primary — delivers real emails to any recipient address)
    if settings.smtp_user.strip() and settings.smtp_password.strip():
        try:
            await asyncio.to_thread(_send_via_smtp_sync, to_email, code)
            logger.info("Verification email sent via SMTP")
            return True
        except smtplib.SMTPAuthenticationError as exc:
            logger.error("SMTP authentication failed for %s: %s", settings.smtp_user, exc)
            raise RuntimeError(
                "Gmail SMTP login failed. Check SMTP_USER and your 16-character Google App Password in apps/api/.env."
            ) from exc
        except Exception as exc:
            logger.error("SMTP send failed for %s: %s", to_email, exc)
            raise RuntimeError(
                "Could not send verification email right now. Please try again in a moment."
            ) from exc

    # 2. Resend API fallback (if SMTP is not configured)
    if settings.resend_api_key.strip():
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

            logger.error(
                "Resend API rejected delivery to %s (%s): %s",
                to_email,
                response.status_code,
                response.text,
            )
            raise RuntimeError(
                "Verification email could not be sent via Resend. Configure Gmail SMTP (SMTP_USER & SMTP_PASSWORD) in apps/api/.env to send to any email address."
            )

    return False
