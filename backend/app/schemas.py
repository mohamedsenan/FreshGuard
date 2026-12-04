"""API response schemas."""

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = "ok"
    model_loaded: bool
    model_version: str | None = None
    feature_count: int | None = None


class PredictionResponse(BaseModel):
    class_name: str
    fruit: str
    freshness: str
    confidence: float = Field(ge=0.0, le=1.0)
    class_probabilities: dict[str, float]
    model_version: str
