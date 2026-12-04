"""Small upload adapter for the Streamlit UI; inference remains shared with FastAPI."""

from __future__ import annotations

from typing import Any, MutableMapping

from app.services.prediction_service import predict_image


class UploadTooLargeError(ValueError):
    """Raised when an uploaded image exceeds the configured byte limit."""


RESULT_STATE_KEY = "freshguard_result"
ERROR_STATE_KEY = "freshguard_error"
IMAGE_SIGNATURE_STATE_KEY = "freshguard_image_signature"


def read_streamlit_image_bytes(source: Any) -> bytes:
    """Read bytes from either Streamlit image widget without changing its cursor."""
    if isinstance(source, (bytes, bytearray, memoryview)):
        return bytes(source)

    getvalue = getattr(source, "getvalue", None)
    if not callable(getvalue):
        raise TypeError("Image source must be bytes or a Streamlit UploadedFile")
    image_bytes = getvalue()
    if not isinstance(image_bytes, (bytes, bytearray, memoryview)):
        raise TypeError("Streamlit image source did not return bytes")
    return bytes(image_bytes)


def synchronize_prediction_state(
    session_state: MutableMapping[str, Any], image_signature: tuple[str, str] | None
) -> bool:
    """Clear any displayed result when the active source or image changes."""
    if session_state.get(IMAGE_SIGNATURE_STATE_KEY) == image_signature:
        return False
    session_state[IMAGE_SIGNATURE_STATE_KEY] = image_signature
    session_state.pop(RESULT_STATE_KEY, None)
    session_state.pop(ERROR_STATE_KEY, None)
    return True


def clear_prediction_state(session_state: MutableMapping[str, Any]) -> None:
    """Remove result, error, and image identity when the user clears the image."""
    session_state.pop(RESULT_STATE_KEY, None)
    session_state.pop(ERROR_STATE_KEY, None)
    session_state.pop(IMAGE_SIGNATURE_STATE_KEY, None)


def predict_streamlit_upload(
    bundle: dict[str, Any], image_source: Any, max_upload_bytes: int
) -> dict[str, Any]:
    """Enforce the UI upload limit and delegate unchanged to shared V1 inference."""
    image_bytes = read_streamlit_image_bytes(image_source)
    if len(image_bytes) > max_upload_bytes:
        raise UploadTooLargeError(
            f"Image exceeds the {max_upload_bytes}-byte upload limit."
        )
    return predict_image(bundle, image_bytes)
