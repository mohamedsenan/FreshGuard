export type FreshnessStatus = 'fresh' | 'rotten';

export interface HealthResponse {
  status: string;
  model_loaded: boolean;
  model_version: string;
  feature_count: number;
}

export interface PredictionResponse {
  class_name: string;
  fruit: string;
  freshness: FreshnessStatus | string;
  /** Legacy API field: the predicted class's uncalibrated model probability. */
  confidence: number;
  class_probabilities: Record<string, number>;
  model_version: string;
}

export interface ValidationErrorItem {
  type: string;
  loc: Array<string | number>;
  msg: string;
  input?: unknown;
}

export interface ApiErrorEnvelope {
  detail?: string | ValidationErrorItem[];
}

export interface RankedPrediction {
  className: string;
  fruit: string;
  freshness: FreshnessStatus | string;
  probability: number;
}
