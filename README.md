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
no model-path override is needed for local use or Render's `backend` root.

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
- `confidence`: the Random Forest probability for the predicted class.
- `class_probabilities`: probabilities for all 16 classes.
- `model_version`: bundle version (`1.0`).

The frontend sorts `class_probabilities` and shows the top three. See
[`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) for request and error details.

## Environment variables

### Backend

| Variable | Default | Purpose |
| --- | --- | --- |
| `FRESHGUARD_MODEL_PATH` | Resolved from `backend/app` | Optional model artifact path override. |
| `FRESHGUARD_MAX_UPLOAD_BYTES` | `10485760` | Maximum uploaded image size (10 MiB). |
| `FRESHGUARD_CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated explicit browser origins. Wildcard origins are rejected. |
| `PORT` | Provided by Render | HTTP port used by the Render start command. |
| `PYTHON_VERSION` | Set to `3.12.16` on Render | Selects the tested Python runtime. |

### Frontend

| Variable | Local template value | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8000` | Backend base URL, embedded into the Vite build. |

Set `VITE_API_URL` to the actual deployed backend URL before a production
frontend build. Set the backend's `FRESHGUARD_CORS_ORIGINS` to the actual
frontend origin. Do not include a trailing path such as `/api/v1` in either
base URL or origin.

## Render deployment

The expected GitHub repository is
[`mohamedsenan/FreshGuard`](https://github.com/mohamedsenan/FreshGuard). Select
that repository when creating the two Render services. This preparation did
not inspect or change Git settings.

### Backend Web Service

| Setting | Value |
| --- | --- |
| Root Directory | `backend` |
| Runtime | Python 3 |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Python version | Set `PYTHON_VERSION=3.12.16` |
| Health Check Path | `/api/v1/health` |

Set `FRESHGUARD_MAX_UPLOAD_BYTES=10485760`. Once the static site URL is assigned,
set `FRESHGUARD_CORS_ORIGINS` to that exact HTTPS origin, for example the value
format `https://<assigned-frontend-hostname>` (replace the placeholder with the
actual Render hostname). If local development access is also needed, append
the two local origins as comma-separated entries. Do not use `*`.

Backend environment values to enter in Render:

```text
PYTHON_VERSION=3.12.16
FRESHGUARD_MAX_UPLOAD_BYTES=10485760
FRESHGUARD_CORS_ORIGINS=https://<assigned-frontend-hostname>
```

The model path is resolved relative to the backend package and is independent
of the service working directory. The model file must remain part of the
repository deployment source for the SHA-256 check to pass.

### Frontend Static Site

| Setting | Value |
| --- | --- |
| Root Directory | `frontend` |
| Build Command | `npm install && npm run build` |
| Publish Directory | `dist` |
| Environment variable | `VITE_API_URL` set to the actual backend HTTPS base URL |

Set `VITE_API_URL` before the static-site build because Vite embeds it in the
generated JavaScript. No production URL is prefilled in this repository.
Enter `VITE_API_URL=https://<assigned-backend-hostname>` in the Static Site's
environment settings, replacing the placeholder with the assigned backend URL.
The frontend checks for a missing or localhost API URL in production, but the
production build cannot be finalized until Render assigns the backend URL.

Render's [Free web services](https://render.com/docs/free) spin down after 15
minutes without inbound traffic and can take about a minute to spin back up.
That can cause a cold start on the first request after inactivity; Render
Static Sites do not use a running web-service instance.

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
