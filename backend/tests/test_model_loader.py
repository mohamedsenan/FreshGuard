from pathlib import Path

from app.model_loader import EXPECTED_CLASSES, load_model_bundle


def test_real_model_bundle_matches_v1_contract():
    bundle = load_model_bundle()
    model = bundle["model"]

    assert type(model).__name__ == "RandomForestClassifier"
    assert model.n_features_in_ == 24
    assert list(bundle["classes"]) == list(EXPECTED_CLASSES)
    assert list(model.classes_) == list(range(16))
    assert bundle["feature_count"] == 24
    assert bundle["image_size"] == (128, 128)
    assert bundle["feature_type"] == "HSV Histogram"
    assert bundle["version"] == "1.0"
    assert bundle["test_accuracy"] == 0.8977
    assert bundle["test_macro_f1"] == 0.8964
    assert model.get_params()["n_estimators"] == 200
    assert model.get_params()["max_depth"] == 20


def test_model_artifact_is_present():
    assert Path("backend/model/freshguard_v1.joblib").is_file()
