"""Small upload adapter for the Streamlit UI; inference remains shared with FastAPI."""

from __future__ import annotations

from typing import Any

from app.services.prediction_service import predict_image


class UploadTooLargeError(ValueError):
    """Raised when an uploaded image exceeds the configured byte limit."""


def predict_streamlit_upload(
    bundle: dict[str, Any], image_bytes: bytes, max_upload_bytes: int
) -> dict[str, Any]:
    """Enforce the UI upload limit and delegate unchanged to shared V1 inference."""
    if len(image_bytes) > max_upload_bytes:
        raise UploadTooLargeError(
            f"Image exceeds the {max_upload_bytes}-byte upload limit."
        )
    return predict_image(bundle, image_bytes)
