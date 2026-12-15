from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import AsyncSessionLocal, get_db
from app.routers.auth import router as auth_router
from app.routers.billing import router as billing_router
from app.routers.onboarding import router as onboarding_router
from app.routers.progress import router as progress_router
from app.services.progression import seed_reference_tables


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        async with AsyncSessionLocal() as db:
            await seed_reference_tables(db)
    except Exception:
        if settings.app_env != "development":
            raise
        # Allow app startup even if DB is temporarily unreachable in unit tests
        pass
    yield


app = FastAPI(
    title="rewire. API",
    version="0.2.0",
    description="Backend API for rewire.: The art of thinking.",
    lifespan=lifespan,
    docs_url="/docs" if settings.debug else None,
    redoc_url="/redoc" if settings.debug else None,
    openapi_url="/openapi.json" if settings.debug else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if settings.app_env == "development" else settings.cors_origins,
    allow_credentials=False,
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
        raise HTTPException(status_code=503, detail="Database unavailable")
    return {
        "status": "ok",
        "service": settings.app_name,
        "db": db_status,
    }
