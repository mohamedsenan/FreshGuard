"""HTTP endpoints for health checks and image prediction."""

from fastapi import APIRouter, File, HTTPException, Request, UploadFile, status
from starlette.concurrency import run_in_threadpool

from app.config import MAX_UPLOAD_BYTES
from app.schemas import HealthResponse, PredictionResponse
from app.services.image_processor import ImageProcessingError
from app.services.prediction_service import predict_image


router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["health"])
def health(request: Request) -> HealthResponse:
    bundle = getattr(request.app.state, "model_bundle", None)
    return HealthResponse(
        status="ok" if bundle is not None else "unavailable",
        model_loaded=bundle is not None,
        model_version=str(bundle["version"]) if bundle else None,
        feature_count=int(bundle["feature_count"]) if bundle else None,
    )


@router.post(
    "/predict",
    response_model=PredictionResponse,
    tags=["prediction"],
    responses={
        400: {"description": "Invalid image"},
        413: {"description": "Image exceeds the configured upload limit"},
        503: {"description": "Model is unavailable"},
    },
)
async def predict(request: Request, image: UploadFile = File(...)) -> PredictionResponse:
    bundle = getattr(request.app.state, "model_bundle", None)
    if bundle is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Prediction model is unavailable",
        )

    image_bytes = await image.read(MAX_UPLOAD_BYTES + 1)
    if len(image_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"Image exceeds the {MAX_UPLOAD_BYTES}-byte upload limit",
        )
    if not image_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image is empty",
        )

    try:
        result = await run_in_threadpool(predict_image, bundle, image_bytes)
    except ImageProcessingError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    return PredictionResponse(**result)
