# FreshGuard AI

FreshGuard AI is a visual fruit freshness classifier. A React interface submits
an image to a FastAPI service, which extracts the V1 HSV histogram features and
uses the protected Random Forest artifact to estimate one of 16 fruit and
freshness classes.

The model evaluates image color distributions only. Its output is a
probabilistic visual estimate, not a food-safety certification.

## Features

- Classifies apple, banana, grape, guava, jujube, orange, pomegranate, and
  strawberry as fresh or rotten.
- Returns the winning class and probabilities for all 16 classes; the frontend
  ranks and displays the top three.
- Uses a documented, notebook-matched 24-value HSV histogram pipeline.
- Validates the model artifact SHA-256 at startup before deserializing it.
- Exposes health and image prediction endpoints through FastAPI.

## Technology

- Backend: Python 3.12, FastAPI, scikit-learn 1.6.1, joblib, NumPy, OpenCV,
  Pillow, and Uvicorn.
- Frontend: React 19, TypeScript, Vite, Tailwind CSS, and Lucide.
- Model: fixed `RandomForestClassifier`, 200 estimators, maximum depth 20,
  24 input features.

## Repository layout

```text
FreshGuard-AI/
├── backend/
│   ├── app/                 # FastAPI routes, model loading, preprocessing
│   ├── model/               # Protected V1 joblib bundle
│   ├── tests/               # Backend and API regression tests
│   ├── requirements.txt
│   └── requirements-dev.txt
├── streamlit_app.py         # Free single-service deployment entry point
├── requirements.txt         # Streamlit Community Cloud dependencies
├── .streamlit/config.toml   # Theme and 10 MiB upload limit
├── docs/                    # API contract and task notes
├── frontend/
│   ├── src/                 # React application and API client
│   ├── package.json
│   └── package-lock.json
└── FreshGuard_AI_5_Models.ipynb
```

## Dataset and ML pipeline

The training notebook loads the `raw` configuration of the Hugging Face dataset
[`Project-AgML/fresh_rotten_fruit_classification`](https://huggingface.co/datasets/Project-AgML/fresh_rotten_fruit_classification).
It audits exact decoded-pixel duplicates, keeps one copy of each duplicate
group, then creates stratified train, validation, and test splits. The
notebook uses `LabelEncoder` for the 16 lexicographically ordered combined
fruit/freshness labels.

For each input image, the verified preprocessing is:

1. Convert to RGB with Pillow and resize to 128×128 using `.resize((128, 128))`
   without an explicit resampling filter.
2. Convert RGB to HSV with OpenCV.
3. Calculate three 8-bin histograms in H, S, V order. The ranges are `[0, 180]`
   for hue and `[0, 256]` for saturation and value.
4. Normalize each histogram with OpenCV's default `cv2.normalize` settings,
   flatten, and concatenate H then S then V.
5. Return a 24-value `float32` vector.

The saved model bundle reports evaluation on **479 test images** with **89.77%
accuracy** and **89.64% macro F1**. These are held-out test-set results; they do
not establish performance on mobile cameras or independently collected
real-world images. External real-world validation is still needed.

The V1 artifact is `backend/model/freshguard_v1.joblib` (31,774,018 bytes), with
SHA-256:

```text
6b48dd9135b9835f599f83c7438bc7ad29efb81fa694e453b5030bea3159b2fd
```

The application refuses to load a model whose digest or V1 metadata does not
match the protected baseline. Do not retrain or resave this artifact as part of
backend development.

## Local setup

### Backend

From the repository root:

```bash
python3.12 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
cp backend/.env.example backend/.env
```

Create `backend/.env` from `backend/.env.example` if you need to override the
defaults. The model path resolves from the application package by default, so
no model-path override is needed for local use or Streamlit Community Cloud.

Start the API from the repository root:

```bash
backend/.venv/bin/python -m uvicorn app.main:app --app-dir backend --env-file backend/.env --host 127.0.0.1 --port 8000
```

The interactive API docs are at `http://127.0.0.1:8000/docs`.

### Frontend

From the repository root:

```bash
cp frontend/.env.example frontend/.env
npm --prefix frontend ci
npm --prefix frontend run dev -- --host 127.0.0.1
```

The local template sets `VITE_API_URL=http://localhost:8000`. The Vite dev
server also has an `/api` proxy, but the API client uses `VITE_API_URL` when it
is set. In production, the frontend requires an explicit non-local backend URL;
it does not fall back to localhost.

### Streamlit interface

The separate Community Cloud entry point uses the shared backend model loader,
image processor, and prediction service. From the repository root:

```bash
python3.12 -m pip install -r requirements.txt
python3.12 -m streamlit run streamlit_app.py
```

The React and FastAPI apps remain available for local use and other hosting.
The Streamlit interface calls the same `predict_image` implementation and
supports the same 10 MiB maximum image size.

### Backend tests

Install development dependencies and run the suite:

```bash
backend/.venv/bin/python -m pip install -r backend/requirements-dev.txt
backend/.venv/bin/python -m pytest backend/tests -v
```

## API

Base path: `/api/v1`

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Reports model readiness, bundle version, and feature count. |
| `POST` | `/predict` | Accepts one `multipart/form-data` file field named `image`. |

Prediction responses contain:

- `class_name`: combined label such as `banana_fresh`.
- `fruit` and `freshness`: the split class label.
- `confidence`: legacy field containing the predicted class's Random Forest
  probability estimate; it is not calibrated as the chance that the label is
  correct.
- `class_probabilities`: probabilities for all 16 classes.
- `model_version`: bundle version (`1.0`).

The frontend sorts `class_probabilities` and shows the top three. See
[`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) for request and error details.
See [`docs/MODEL_RELIABILITY_AUDIT.md`](docs/MODEL_RELIABILITY_AUDIT.md) for
the input parity, class decoding, and probability interpretation audit.

## Environment variables

### FastAPI backend (if separately hosted)

| Variable | Default | Purpose |
| --- | --- | --- |
| `FRESHGUARD_MODEL_PATH` | Resolved from `backend/app` | Optional model artifact path override. |
| `FRESHGUARD_MAX_UPLOAD_BYTES` | `10485760` | Maximum uploaded image size (10 MiB). |
| `FRESHGUARD_CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated explicit browser origins. Wildcard origins are rejected. |

### React frontend (if separately hosted)

| Variable | Local template value | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8000` | Backend base URL, embedded into the Vite build. |

Set `VITE_API_URL` to the actual deployed backend URL before a production
frontend build. Set the backend's `FRESHGUARD_CORS_ORIGINS` to the actual
frontend origin. Do not include a trailing path such as `/api/v1` in either
base URL or origin.

## Free deployment: Streamlit Community Cloud

### Platform decision

Use Streamlit Community Cloud for the free deployment. Vercel can host the
FastAPI app, but standard function requests are limited to 4.5 MB while
FreshGuard currently supports uploads up to 10 MiB. Vercel's documented 20 MiB
request-body beta requires a 4 GB Performance memory configuration, outside the
requested free standard setup. Keeping the React + FastAPI upload contract on
Vercel would otherwise require lowering the upload limit or adding direct
upload storage and more architecture.

Streamlit runs the interface and existing inference code together, so uploads
do not pass through a serverless function request cap. The protected model file
is 31,774,018 bytes at `backend/model/freshguard_v1.joblib`. Inference reuses
the existing backend prediction service, and model loading is cached once per
app process. Streamlit documents shared resource allocations that can range
from approximately 690 MB minimum to 2.7 GB maximum memory; allocations may
vary and are not a fixed performance guarantee. No external storage, API key,
or production URL is required.

The original architecture is React/Vite → FastAPI → shared inference code.
The free deployment runs Streamlit → that same inference code in one service.
The existing React frontend, FastAPI routes, and API contract remain available;
the Streamlit entry point shares their protected model and prediction logic.

### Streamlit Community Cloud deployment

1. In GitHub Desktop, make sure the repository includes `streamlit_app.py`,
   root `requirements.txt`, `.streamlit/config.toml`, and the unchanged model at
   `backend/model/freshguard_v1.joblib`.
2. Commit and push the local changes using GitHub Desktop.
3. Sign in at [Streamlit Community Cloud](https://share.streamlit.io/) and
   connect the GitHub account with admin access to the repository. Public
   repositories are available after connecting; private repository access can
   be authorized in Streamlit's linked-account settings.
4. Choose **Create app**, select `mohamedsenan/FreshGuard` and the branch you
   use, set the app's root directory to the repository root, and set **Main
   file path** to `streamlit_app.py`.
5. Under **Advanced settings**, select Python **3.12**, then deploy. No secrets
   or environment variables are required for the default configuration.
6. After the app starts, upload a small test image and confirm a class, a
   confidence value, and all 16 class probabilities appear. Check Community
   Cloud's app logs if dependency installation or model integrity checks fail.

Streamlit assigns the app URL during deployment; no production URL is
hard-coded here. To publish future changes, edit locally, review and commit in
GitHub Desktop, then push. Community Cloud detects the repository update and
restarts the app.

### Environment variables

No environment variables are required for the default Streamlit deployment.
Its uploader and `.streamlit/config.toml` both enforce a 10 MiB maximum.
`FRESHGUARD_MAX_UPLOAD_BYTES` continues to configure the separate FastAPI app.

### Free-tier limitations

- Community Cloud resources are shared, may change, and are not guaranteed.
  The first visit after the app has gone idle may take longer while the app
  wakes and the cached model initializes.
- The app uses memory for the uploaded image, preview, and inference. The
  10 MiB limit and decompression-bomb checks help limit memory exhaustion.
- The React and FastAPI applications remain intact, but are not the selected
  public deployment path because of Vercel Hobby's request-body limit.

The earlier two-service Render setup is no longer the recommended free route;
the current deployment path is Streamlit Community Cloud.

## Limitations and next steps

- The classifier only knows the eight trained fruits and two freshness labels;
  other objects are still assigned one of the 16 classes.
- HSV histograms can shift with lighting, background, framing, and camera
  processing.
- The model estimates visible surface color. It cannot detect internal rot,
  pathogens, toxins, or other food-safety hazards.
- External evaluation on real mobile-camera images is required before making
  real-world performance claims.
- A useful next step is to collect a separate, representative external dataset
  and report per-class performance under varied capture conditions.
