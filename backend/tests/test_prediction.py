from __future__ import annotations

from app.model_loader import EXPECTED_CLASSES


def test_real_model_prediction_response(client, synthetic_png):
    response = client.post(
        "/api/v1/predict",
        files={"image": ("synthetic.png", synthetic_png, "image/png")},
    )

    assert response.status_code == 200, response.text
    result = response.json()
    assert set(result) == {
        "class_name", "fruit", "freshness", "confidence",
        "class_probabilities", "model_version",
    }
    assert result["class_name"] in EXPECTED_CLASSES
    fruit, freshness = result["class_name"].rsplit("_", maxsplit=1)
    assert result["fruit"] == fruit
    assert result["freshness"] == freshness
    assert freshness in {"fresh", "rotten"}
    assert isinstance(result["confidence"], (int, float))
    assert 0.0 <= result["confidence"] <= 1.0
    assert set(result["class_probabilities"]) == set(EXPECTED_CLASSES)
    assert all(
        isinstance(value, (int, float)) and 0.0 <= value <= 1.0
        for value in result["class_probabilities"].values()
    )
    assert abs(sum(result["class_probabilities"].values()) - 1.0) < 1e-6
    assert result["confidence"] == result["class_probabilities"][result["class_name"]]
    assert result["model_version"] == "1.0"


def test_empty_upload_is_rejected(client):
    response = client.post(
        "/api/v1/predict", files={"image": ("empty.png", b"", "image/png")}
    )
    assert response.status_code == 400


def test_corrupted_image_is_rejected(client):
    response = client.post(
        "/api/v1/predict",
        files={"image": ("corrupt.png", b"not a valid image", "image/png")},
    )
    assert response.status_code == 400


def test_unsupported_file_is_rejected(client):
    response = client.post(
        "/api/v1/predict",
        files={"image": ("notes.txt", b"plain text", "text/plain")},
    )
    assert response.status_code == 400


def test_oversized_upload_is_rejected(client):
    from app.api import routes

    original_limit = routes.MAX_UPLOAD_BYTES
    routes.MAX_UPLOAD_BYTES = 64
    try:
        response = client.post(
            "/api/v1/predict",
            files={"image": ("large.png", b"x" * 65, "image/png")},
        )
    finally:
        routes.MAX_UPLOAD_BYTES = original_limit
    assert response.status_code == 413


def test_missing_file_field_is_rejected(client):
    response = client.post("/api/v1/predict", data={})
    assert response.status_code == 422


def test_invalid_json_request_is_rejected(client):
    response = client.post("/api/v1/predict", json={"image": "not multipart"})
    assert response.status_code == 422
