# FreshGuard AI Backend

FastAPI service for the fixed FreshGuard V1 fruit freshness classifier. The
serialized model is loaded once at application startup and is never retrained or
saved by the service.

## Setup

From the repository root, create/use a Python 3.12 virtual environment and
install the backend dependencies:

```bash
python3.12 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
```

Run the development server from the repository root:

```bash
backend/.venv/bin/python -m uvicorn app.main:app --app-dir backend --reload
```

Interactive API documentation is available at `/docs`.

## Endpoints

- `GET /api/v1/health` reports whether the V1 bundle loaded.
- `POST /api/v1/predict` accepts one multipart form field named `image` and
  returns the predicted fruit, freshness, confidence, and class probabilities.

The upload limit defaults to 10 MiB and can be changed with
`FRESHGUARD_MAX_UPLOAD_BYTES`. `FRESHGUARD_MODEL_PATH` can point to a different
artifact path for deployment, but the bundle must satisfy the fixed V1 contract.

## Model and preprocessing contract

The loader validates the model type, 24 input features, 128×128 image size,
feature type, and class mapping. Image processing follows the notebook's
`extract_hsv_features` implementation: PIL RGB conversion and default resize,
OpenCV RGB-to-HSV conversion, eight-bin H/S/V histograms with notebook ranges,
default OpenCV histogram normalization, H/S/V concatenation, and `float32`
output. No scaler or additional transformation is applied.
