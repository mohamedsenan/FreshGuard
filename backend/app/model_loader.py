"""Read-only loading and validation for the fixed V1 model bundle."""

from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier

from app.config import MODEL_PATH


EXPECTED_CLASSES = (
    "apple_fresh", "apple_rotten",
    "banana_fresh", "banana_rotten",
    "grape_fresh", "grape_rotten",
    "guava_fresh", "guava_rotten",
    "jujube_fresh", "jujube_rotten",
    "orange_fresh", "orange_rotten",
    "pomegranate_fresh", "pomegranate_rotten",
    "strawberry_fresh", "strawberry_rotten",
)
EXPECTED_FEATURE_COUNT = 24
EXPECTED_IMAGE_SIZE = (128, 128)
EXPECTED_FEATURE_TYPE = "HSV Histogram"
EXPECTED_BUNDLE_VERSION = "1.0"
EXPECTED_MODEL_SHA256 = "6b48dd9135b9835f599f83c7438bc7ad29efb81fa694e453b5030bea3159b2fd"


class ModelLoadError(RuntimeError):
    """Raised when the V1 model artifact is missing or violates its contract."""


def load_model_bundle(path: Path | str = MODEL_PATH) -> dict[str, Any]:
    """Load the existing bundle without writing to or transforming the artifact."""
    model_path = Path(path)
    if not model_path.is_file():
        raise ModelLoadError(f"Model artifact does not exist: {model_path}")

    digest = hashlib.sha256(model_path.read_bytes()).hexdigest()
    if digest != EXPECTED_MODEL_SHA256:
        raise ModelLoadError(
            "Model artifact SHA-256 does not match the protected FreshGuard V1 baseline"
        )

    try:
        bundle = joblib.load(model_path)
    except Exception as exc:
        raise ModelLoadError(f"Could not load model artifact: {exc}") from exc

    required_keys = {
        "model", "classes", "feature_type", "feature_count", "image_size",
        "test_accuracy", "test_macro_f1", "version",
    }
    if not isinstance(bundle, dict):
        raise ModelLoadError("Model bundle must be a dictionary")
    missing = required_keys.difference(bundle)
    if missing:
        raise ModelLoadError(f"Model bundle is missing keys: {sorted(missing)}")

    model = bundle["model"]
    if not isinstance(model, RandomForestClassifier):
        raise ModelLoadError("V1 model must be a RandomForestClassifier")
    if int(bundle["feature_count"]) != EXPECTED_FEATURE_COUNT:
        raise ModelLoadError("Bundle feature_count does not match the V1 contract")
    if int(getattr(model, "n_features_in_", -1)) != EXPECTED_FEATURE_COUNT:
        raise ModelLoadError("Estimator n_features_in_ does not match the V1 contract")
    if tuple(bundle["image_size"]) != EXPECTED_IMAGE_SIZE:
        raise ModelLoadError("Bundle image_size does not match the V1 contract")
    if bundle["feature_type"] != EXPECTED_FEATURE_TYPE:
        raise ModelLoadError("Bundle feature_type does not match the V1 contract")
    if str(bundle["version"]) != EXPECTED_BUNDLE_VERSION:
        raise ModelLoadError("Bundle version does not match the V1 contract")
    if tuple(bundle["classes"]) != EXPECTED_CLASSES:
        raise ModelLoadError("Bundle class mapping does not match the V1 contract")
    if float(bundle["test_accuracy"]) != 0.8977:
        raise ModelLoadError("Bundle test_accuracy does not match the V1 baseline")
    if float(bundle["test_macro_f1"]) != 0.8964:
        raise ModelLoadError("Bundle test_macro_f1 does not match the V1 baseline")
    params = model.get_params(deep=False)
    if params.get("n_estimators") != 200 or params.get("max_depth") != 20:
        raise ModelLoadError("Estimator configuration does not match the V1 baseline")

    estimator_classes = np.asarray(model.classes_)
    if not np.array_equal(estimator_classes, np.arange(len(EXPECTED_CLASSES))):
        raise ModelLoadError("Estimator classes_ do not map to bundle classes by index")

    return bundle
