from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.routers.auth import router as auth_router
from app.routers.billing import router as billing_router
from app.routers.onboarding import router as onboarding_router
from app.routers.progress import router as progress_router

app = FastAPI(
    title="rewire. API",
    version="0.1.0",
    description="Backend API for rewire. — The art of thinking.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if settings.app_env == "development" else settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(onboarding_router)
app.include_router(progress_router)
app.include_router(billing_router)


@app.get("/health", tags=["system"])
async def health_check(db: AsyncSession = Depends(get_db)) -> dict[str, str]:
    db_status = "connected"
    try:
        await db.execute(text("SELECT 1"))
    except Exception:
        db_status = "unavailable"
    return {
        "status": "ok",
        "service": settings.app_name,
        "db": db_status,
    }
