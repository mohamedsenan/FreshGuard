"""Notebook-compatible HSV histogram extraction."""

from __future__ import annotations

from io import BytesIO
import warnings

import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

from app.model_loader import EXPECTED_FEATURE_COUNT, EXPECTED_IMAGE_SIZE


class ImageProcessingError(ValueError):
    """Raised when input bytes cannot be decoded as an image."""


def extract_hsv_features(image: Image.Image) -> np.ndarray:
    """Reproduce the feature extraction implemented in notebook cell 11."""
    rgb_image = image.convert("RGB").resize(EXPECTED_IMAGE_SIZE)
    rgb = np.array(rgb_image)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)

    features: list[float] = []
    channel_ranges = ([0, 180], [0, 256], [0, 256])
    for channel in range(3):
        hist = cv2.calcHist(
            [hsv], [channel], None, [8], channel_ranges[channel]
        )
        hist = cv2.normalize(hist, hist).flatten()
        features.extend(hist)

    result = np.asarray(features, dtype=np.float32)
    if result.shape != (EXPECTED_FEATURE_COUNT,):
        raise ImageProcessingError(
            f"Expected {EXPECTED_FEATURE_COUNT} features, got {result.shape}"
        )
    if not np.isfinite(result).all():
        raise ImageProcessingError("Image preprocessing produced non-finite features")
    return result


def extract_hsv_features_from_bytes(image_bytes: bytes) -> np.ndarray:
    """Decode image bytes and extract the V1 feature vector."""
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(BytesIO(image_bytes)) as image:
                image.load()
                return extract_hsv_features(image)
    except (
        UnidentifiedImageError,
        OSError,
        ValueError,
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
    ) as exc:
        raise ImageProcessingError("Uploaded file is not a valid supported image") from exc
