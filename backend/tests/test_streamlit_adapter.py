from __future__ import annotations

from io import BytesIO

import numpy as np
import pytest

from app.model_loader import EXPECTED_CLASSES
from app.services.image_processor import extract_hsv_features_from_bytes
from app.streamlit_adapter import (
    ERROR_STATE_KEY,
    IMAGE_SIGNATURE_STATE_KEY,
    RESULT_STATE_KEY,
    UploadTooLargeError,
    predict_streamlit_upload,
    synchronize_prediction_state,
)


def test_streamlit_adapter_uses_shared_prediction_and_returns_all_classes(
    client, synthetic_png
):
    # Ensure the application lifespan loaded the same fixed bundle as FastAPI.
    bundle = client.app.state.model_bundle
    result = predict_streamlit_upload(bundle, synthetic_png, len(synthetic_png) + 1)

    assert result["class_name"] in EXPECTED_CLASSES
    assert set(result["class_probabilities"]) == set(EXPECTED_CLASSES)
    assert sum(result["class_probabilities"].values()) == pytest.approx(1.0)


def test_streamlit_adapter_rejects_oversized_upload_before_inference():
    with pytest.raises(UploadTooLargeError, match="upload limit"):
        predict_streamlit_upload({}, b"x" * 65, 64)


def test_camera_and_file_widget_bytes_share_the_same_feature_vector(
    client, synthetic_png, monkeypatch
):
    from app import streamlit_adapter

    seen_features = []

    def capture_prediction_input(bundle, image_bytes):
        features = extract_hsv_features_from_bytes(image_bytes)
        seen_features.append(features)
        return {"feature_count": int(features.size)}

    monkeypatch.setattr(streamlit_adapter, "predict_image", capture_prediction_input)
    bundle = client.app.state.model_bundle
    file_upload = BytesIO(synthetic_png)
    camera_capture = BytesIO(synthetic_png)

    uploaded_result = predict_streamlit_upload(
        bundle, file_upload, len(synthetic_png) + 1
    )
    captured_result = predict_streamlit_upload(
        bundle, camera_capture, len(synthetic_png) + 1
    )

    assert uploaded_result == captured_result == {"feature_count": 24}
    np.testing.assert_array_equal(seen_features[0], seen_features[1])


def test_switching_image_sources_clears_stale_prediction_state():
    state = {
        IMAGE_SIGNATURE_STATE_KEY: ("upload", "first-image"),
        RESULT_STATE_KEY: {"class_name": "apple_fresh"},
        ERROR_STATE_KEY: "old error",
    }

    assert synchronize_prediction_state(state, ("camera", "second-image"))
    assert RESULT_STATE_KEY not in state
    assert ERROR_STATE_KEY not in state

    state[RESULT_STATE_KEY] = {"class_name": "banana_rotten"}
    assert synchronize_prediction_state(state, None)
    assert RESULT_STATE_KEY not in state
