"""Runtime configuration for the FreshGuard API."""

import os
from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parents[1]
DEFAULT_MODEL_PATH = BACKEND_DIR / "model" / "freshguard_v1.joblib"
DEFAULT_CORS_ORIGINS = (
    "http://localhost:5173",
    "http://127.0.0.1:5173",
)


def _positive_int(name: str, default: int) -> int:
    value = int(os.getenv(name, str(default)))
    if value <= 0:
        raise ValueError(f"{name} must be a positive integer")
    return value


def parse_cors_origins(value: str | None) -> list[str]:
    if value is None:
        return list(DEFAULT_CORS_ORIGINS)

    origins = list(
        dict.fromkeys(
            origin.strip().rstrip("/")
            for origin in value.split(",")
            if origin.strip()
        )
    )
    if "*" in origins:
        raise ValueError(
            "FRESHGUARD_CORS_ORIGINS must list explicit origins; wildcard is not allowed"
        )
    return origins


MODEL_PATH = Path(os.getenv("FRESHGUARD_MODEL_PATH", str(DEFAULT_MODEL_PATH))).expanduser()
MAX_UPLOAD_BYTES = _positive_int("FRESHGUARD_MAX_UPLOAD_BYTES", 10 * 1024 * 1024)
CORS_ORIGINS_SETTING = os.getenv("FRESHGUARD_CORS_ORIGINS")
CORS_ALLOWED_ORIGINS = parse_cors_origins(CORS_ORIGINS_SETTING)
SERVICE_NAME = "FreshGuard AI API"
