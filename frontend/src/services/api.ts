import type {
  ApiErrorEnvelope,
  HealthResponse,
  PredictionResponse,
  RankedPrediction,
} from '../types/api';

const DEFAULT_API_URL = 'http://localhost:8000';

export class ApiRequestError extends Error {
  readonly status?: number;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    options?: { status?: number; isNetworkError?: boolean },
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = options?.status;
    this.isNetworkError = options?.isNetworkError ?? false;
  }
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL;
  const trimmed = typeof configured === 'string'
    ? configured.trim().replace(/\/+$/, '')
    : '';

  if (trimmed) {
    if (import.meta.env.PROD) {
      let hostname = '';
      try {
        hostname = new URL(trimmed).hostname.toLowerCase();
      } catch {
        throw new ApiRequestError('VITE_API_URL must be an absolute backend URL in production.');
      }
      if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
        throw new ApiRequestError(
          'VITE_API_URL points to localhost in a production build. Set it to the deployed backend URL.',
        );
      }
    }
    return trimmed;
  }

  if (import.meta.env.DEV) {
    return DEFAULT_API_URL;
  }

  throw new ApiRequestError(
    'VITE_API_URL is required for production. Set it to the deployed backend URL and rebuild the frontend.',
  );
}

function extractErrorMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === 'object' && 'detail' in payload) {
    const { detail } = payload as ApiErrorEnvelope;
    if (typeof detail === 'string' && detail.trim().length > 0) {
      return detail;
    }
    if (Array.isArray(detail) && detail.length > 0) {
      const messages = detail
        .map((item) => {
          const location = Array.isArray(item.loc) ? item.loc.join('.') : '';
          return location ? `${location}: ${item.msg}` : item.msg;
        })
        .filter(Boolean);
      if (messages.length > 0) {
        return messages.join(' ');
      }
    }
  }

  switch (status) {
    case 400:
      return 'The uploaded file could not be decoded as a valid image.';
    case 413:
      return 'The uploaded image exceeds the server size limit (10 MiB).';
    case 422:
      return 'Invalid request payload. Expected multipart field "image".';
    case 503:
      return 'The FreshGuard V1 model is currently unavailable on the server.';
    default:
      return `Request failed with status ${status}.`;
  }
}

async function parseErrorResponse(response: Response): Promise<string> {
  try {
    const data: unknown = await response.json();
    return extractErrorMessage(data, response.status);
  } catch {
    return extractErrorMessage(null, response.status);
  }
}

export async function checkHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}/api/v1/health`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiRequestError(
      `Unable to reach FreshGuard API at ${baseUrl || 'current origin'}. Ensure the FastAPI server is running.`,
      { isNetworkError: true },
    );
  }

  if (!response.ok) {
    const message = await parseErrorResponse(response);
    throw new ApiRequestError(message, { status: response.status });
  }

  return (await response.json()) as HealthResponse;
}

export async function predictFreshness(
  imageFile: File,
  signal?: AbortSignal,
): Promise<PredictionResponse> {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}/api/v1/predict`;

  const formData = new FormData();
  formData.append('image', imageFile);

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      body: formData,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiRequestError(
      `Connection to ${baseUrl || 'the FreshGuard API'} failed. Confirm the backend is running and accessible.`,
      { isNetworkError: true },
    );
  }

  if (!response.ok) {
    const message = await parseErrorResponse(response);
    throw new ApiRequestError(message, { status: response.status });
  }

  return (await response.json()) as PredictionResponse;
}

export function parseClassName(className: string): {
  fruit: string;
  freshness: string;
} {
  const parts = className.split('_');
  if (parts.length >= 2) {
    const freshness = parts[parts.length - 1];
    const fruit = parts.slice(0, -1).join(' ');
    return { fruit, freshness };
  }
  return { fruit: className, freshness: 'unknown' };
}

export function formatTitleCase(value: string): string {
  return value
    .split(/[\s_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function getRankedPredictions(
  classProbabilities: Record<string, number>,
  limit?: number,
): RankedPrediction[] {
  const ranked = Object.entries(classProbabilities)
    .map(([className, probability]) => {
      const { fruit, freshness } = parseClassName(className);
      return {
        className,
        fruit: formatTitleCase(fruit),
        freshness: freshness.toLowerCase(),
        probability,
      };
    })
    .sort((a, b) => b.probability - a.probability);

  return typeof limit === 'number' ? ranked.slice(0, limit) : ranked;
}
