# FreshGuard AI — Frontend

React + TypeScript + Vite + Tailwind CSS frontend for **FreshGuard AI**, integrated with the FastAPI V1 inference backend.

## Prerequisites

- Node.js 20+ and npm
- FreshGuard AI FastAPI backend running at `http://localhost:8000` (see `../backend/README.md`)

## Environment Configuration

Copy `.env.example` to `.env` if needed:

```bash
cp .env.example .env
```

Default configuration:

```env
VITE_API_URL=http://localhost:8000
```

> **Note on CORS during local development:** the backend allows the Vite origins `http://localhost:5173` and `http://127.0.0.1:5173` by default. Configure additional explicit origins with `FRESHGUARD_CORS_ORIGINS` in the backend environment; wildcard origins are rejected.

## Development & Build

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Typecheck & build for production
npm run build

# Run ESLint
npm run lint
```

## API Integration

All API calls live in `src/services/api.ts` and types in `src/types/api.ts`:

- `GET /api/v1/health` — Checks backend and model readiness (`model_loaded`, `model_version`, `feature_count`).
- `POST /api/v1/predict` — Sends `multipart/form-data` with field name `image` and displays the returned `fruit`, `freshness`, `confidence`, and top-3 ranked `class_probabilities` (plus an expandable view of all 16 classes).
