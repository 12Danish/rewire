from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


DEFAULT_JWT_SECRET_KEY = "change-me-in-production-super-secret-key"
MIN_JWT_SECRET_LENGTH = 32


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "rewire-api"
    app_env: str = "development"
    debug: bool = True

    database_url: str = (
        "postgresql+asyncpg://rewire:rewire_dev_password@localhost:5433/rewire"
    )

    jwt_secret_key: str = DEFAULT_JWT_SECRET_KEY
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

    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""
    stripe_lifetime_price_cents: int = 2900
    frontend_url: str = "http://localhost:8081"

    cors_origins: list[str] = [
        "http://localhost:8081",
        "http://localhost:19006",
        "http://10.0.2.2:8081",
    ]

    @model_validator(mode="after")
    def _reject_weak_production_secret(self) -> "Settings":
        if self.app_env != "development" and (
            self.jwt_secret_key == DEFAULT_JWT_SECRET_KEY
            or len(self.jwt_secret_key) < MIN_JWT_SECRET_LENGTH
        ):
            raise ValueError(
                "JWT_SECRET_KEY must be a unique value of at least "
                f"{MIN_JWT_SECRET_LENGTH} characters outside development."
            )
        return self


settings = Settings()
