from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        hide_input_in_errors=True,
    )

    app_name: str = "rewire-api"
    app_env: str = "development"
    debug: bool = True

    database_url: str = (
        "postgresql+asyncpg://rewire:rewire_dev_password@localhost:5433/rewire"
    )

    jwt_secret_key: str = "change-me-in-production-super-secret-key"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 43200  # 30 days
    magic_code_expire_minutes: int = 10

    # Transactional Email
    # Option A (Free, sends to ANY email address — up to 500/day with Gmail App Password):
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_use_tls: bool = True

    # Option B (Resend free tier — requires verified domain for other recipients)
    resend_api_key: str = ""
    email_from: str = "rewire. <onboarding@resend.dev>"

    @model_validator(mode="after")
    def production_safety(self):
        if self.app_env != "development":
            if len(self.jwt_secret_key) < 32 or self.jwt_secret_key.startswith("change-me"):
                raise ValueError("A strong, unique JWT_SECRET_KEY is required outside development")
            if self.debug:
                raise ValueError("DEBUG must be false outside development")
            if not self.frontend_url.startswith("https://"):
                raise ValueError("FRONTEND_URL must use HTTPS outside development")
            if "*" in self.cors_origins:
                raise ValueError("Explicit CORS_ORIGINS are required outside development")
        return self

    # Expo account whose Expo Go tunnels may receive checkout returns (see app.json)
    expo_owner: str = "12danish"

    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""
    stripe_lifetime_price_cents: int = 2900
    frontend_url: str = "http://localhost:8081"

    cors_origins: list[str] = [
        "http://localhost:8081",
        "http://localhost:19006",
        "http://10.0.2.2:8081",
    ]


settings = Settings()
