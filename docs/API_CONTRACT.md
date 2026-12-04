# FreshGuard AI API Contract

Base path: `/api/v1`

## `GET /health`

Returns the model readiness state.

```json
{
  "status": "ok",
  "model_loaded": true,
  "model_version": "1.0",
  "feature_count": 24
}
```

## `POST /predict`

Send `multipart/form-data` with one required file field named `image`. The
backend accepts files Pillow can decode and limits the upload size to 10 MiB by
default (`FRESHGUARD_MAX_UPLOAD_BYTES` can override it).

Successful response:

The following response was captured from a generated synthetic-image smoke
request. It documents the response shape and is not evidence of model accuracy.

```json
{
  "class_name": "banana_fresh",
  "fruit": "banana",
  "freshness": "fresh",
  "confidence": 0.32,
  "class_probabilities": {
    "apple_fresh": 0.075,
    "apple_rotten": 0.015,
    "banana_fresh": 0.32,
    "banana_rotten": 0.015,
    "grape_fresh": 0.01,
    "grape_rotten": 0.075,
    "guava_fresh": 0.015,
    "guava_rotten": 0.13,
    "jujube_fresh": 0.015,
    "jujube_rotten": 0.005,
    "orange_fresh": 0.06,
    "orange_rotten": 0.045,
    "pomegranate_fresh": 0.16,
    "pomegranate_rotten": 0.015,
    "strawberry_fresh": 0.035,
    "strawberry_rotten": 0.01
  },
  "model_version": "1.0"
}
```

`class_probabilities` includes all 16 bundled classes. `confidence` is a legacy
field containing the Random Forest's probability estimate for the predicted
class. It is not a calibrated probability that the prediction is correct.
Clients should label it as a model probability or score and avoid treating a
small gap between leading classes as a verified food-safety determination.

Errors use FastAPI's standard response envelope. Status `400` returns a string
`detail` for an empty or invalid image; `413` returns a string `detail` when the
upload exceeds the configured limit; `503` returns a string `detail` if
prediction is requested without a loaded model. Missing multipart fields or an
unsupported request body return `422` with `detail` as a list of validation
errors, for example:

```json
{
  "detail": [
    {
      "type": "missing",
      "loc": ["body", "image"],
      "msg": "Field required",
      "input": null
    }
  ]
}
```

Clients can rank `class_probabilities` and display the top three predictions
while the response retains all 16 classes.

## Prediction contract

The service uses the protected V1 artifact and the notebook's 24-element
`float32` HSV histogram vector. The artifact SHA-256 is checked before loading;
an artifact with a different digest is rejected.
