"""Prediction logic for the fixed V1 model."""

from __future__ import annotations

from typing import Any

import numpy as np

from app.services.image_processor import extract_hsv_features_from_bytes


def predict_image(bundle: dict[str, Any], image_bytes: bytes) -> dict[str, Any]:
    features = extract_hsv_features_from_bytes(image_bytes)
    model = bundle["model"]
    encoded_prediction = int(model.predict(features.reshape(1, -1))[0])
    classes: list[str] = bundle["classes"]
    if encoded_prediction < 0 or encoded_prediction >= len(classes):
        raise RuntimeError("Model returned a class outside the bundled mapping")

    probabilities = model.predict_proba(features.reshape(1, -1))[0]
    class_indices = [int(value) for value in model.classes_]
    class_probabilities = {
        classes[index]: float(probability)
        for index, probability in zip(class_indices, probabilities, strict=True)
    }
    predicted_class = classes[encoded_prediction]
    fruit, freshness = predicted_class.rsplit("_", maxsplit=1)
    return {
        "class_name": predicted_class,
        "fruit": fruit,
        "freshness": freshness,
        "confidence": class_probabilities[predicted_class],
        "class_probabilities": class_probabilities,
        "model_version": str(bundle["version"]),
    }
