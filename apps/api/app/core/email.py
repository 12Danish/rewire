import logging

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


async def send_magic_code_email(to_email: str, code: str) -> bool:
    """
    Send a 6-digit verification code via Resend's free transactional API.
    Returns True if sent via Resend, False if running without RESEND_API_KEY
    (in which case the code is logged to the API console for local dev).
    """
    if not settings.resend_api_key:
        logger.warning(
            "[DEV EMAIL FALLBACK] RESEND_API_KEY not set. Magic code for %s is: %s",
            to_email,
            code,
        )
        print(f"\n[rewire.] Magic code for {to_email}: {code}\n", flush=True)
        return False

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
        if response.status_code >= 400:
            logger.error(
                "Resend API error (%s): %s", response.status_code, response.text
            )
            raise RuntimeError(
                f"Failed to send verification email via Resend ({response.status_code})"
            )

    return True
