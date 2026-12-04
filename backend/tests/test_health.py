import pytest

from app.config import DEFAULT_CORS_ORIGINS, parse_cors_origins


def test_health_reports_loaded_v1_model(client):
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "model_loaded": True,
        "model_version": "1.0",
        "feature_count": 24,
    }


def test_cors_allows_local_vite_origins(client):
    for origin in ("http://localhost:5173", "http://127.0.0.1:5173"):
        response = client.get(
            "/api/v1/health", headers={"Origin": origin}
        )
        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] == origin
        assert "access-control-allow-credentials" not in response.headers


def test_cors_preflight_allows_prediction_upload(client):
    response = client.options(
        "/api/v1/predict",
        headers={
            "Origin": "http://127.0.0.1:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://127.0.0.1:5173"
    assert "POST" in response.headers["access-control-allow-methods"]
    assert "content-type" in response.headers["access-control-allow-headers"].lower()


def test_cors_does_not_allow_unconfigured_origin(client):
    response = client.get(
        "/api/v1/health", headers={"Origin": "http://example.invalid"}
    )

    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers


def test_cors_origins_can_be_configured_from_environment_value():
    assert parse_cors_origins(
        "https://freshguard-ui.example,http://localhost:5173/"
    ) == ["https://freshguard-ui.example", "http://localhost:5173"]


def test_cors_origins_default_to_local_vite_origins():
    assert parse_cors_origins(None) == list(DEFAULT_CORS_ORIGINS)


def test_cors_rejects_wildcard_origin():
    with pytest.raises(ValueError, match="wildcard is not allowed"):
        parse_cors_origins("*")
