from __future__ import annotations

import pytest

from app.model_loader import EXPECTED_CLASSES
from app.streamlit_adapter import UploadTooLargeError, predict_streamlit_upload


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
