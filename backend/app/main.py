"""FastAPI application entry point."""

from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.config import CORS_ALLOWED_ORIGINS, SERVICE_NAME
from app.model_loader import load_model_bundle


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    app.state.model_bundle = load_model_bundle()
    yield
    app.state.model_bundle = None


app = FastAPI(
    title=SERVICE_NAME,
    description="Freshness classification using the fixed FreshGuard V1 model.",
    version="1.0.0",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
    max_age=600,
)
app.include_router(router, prefix="/api/v1")
