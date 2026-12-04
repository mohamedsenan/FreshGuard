import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  RotateCcw,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';
import { formatTitleCase, getRankedPredictions } from '../services/api';
import type { PredictionResponse } from '../types/api';

interface PredictionResultProps {
  result: PredictionResponse | null;
  error: { message: string; isNetworkError?: boolean } | null;
  isAnalyzing: boolean;
  onReset: () => void;
  onRetry: () => void;
}

function formatPercent(probability: number): string {
  return `${(probability * 100).toFixed(1)}%`;
}

export function PredictionResult({
  result,
  error,
  isAnalyzing,
  onReset,
  onRetry,
}: PredictionResultProps) {
  const [showAllClasses, setShowAllClasses] = useState(false);

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-amber-200 bg-white p-6 shadow-[0_1px_2px_rgba(17,42,31,0.04)]"
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
            {error.isNetworkError ? (
              <WifiOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-serif text-lg font-medium text-[#112A1F]">
              {error.isNetworkError ? 'Backend Service Unavailable' : 'Analysis Failed'}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#112A1F]/75">
              {error.message}
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onRetry}
                disabled={isAnalyzing}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#112A1F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E4634] disabled:opacity-50"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={onReset}
                disabled={isAnalyzing}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#D7D4CC] bg-white px-4 py-2 text-xs font-medium text-[#112A1F] transition-colors hover:bg-[#F2F0EA]"
              >
                Choose Another Image
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!result) {
    return null;
  }

  const isFresh = result.freshness.toLowerCase() === 'fresh';
  const fruitDisplay = formatTitleCase(result.fruit);
  const freshnessDisplay = formatTitleCase(result.freshness);
  const rankedAll = getRankedPredictions(result.class_probabilities);
  const topThree = rankedAll.slice(0, 3);
  const runnerUp = rankedAll[1];
  const scoreGap = runnerUp
    ? (rankedAll[0].probability - runnerUp.probability) * 100
    : null;

  return (
    <section
      aria-label="Classification results"
      className="rounded-2xl border border-[#E4E2DC] bg-white p-6 shadow-[0_1px_2px_rgba(17,42,31,0.04),0_12px_32px_-12px_rgba(17,42,31,0.08)] sm:p-7"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E2DC] pb-5">
        <div>
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#112A1F]/55">
            Leading model label · V{result.model_version}
          </span>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <h3 className="font-serif text-3xl font-semibold tracking-tight text-[#112A1F]">
              {fruitDisplay}
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                isFresh
                  ? 'border border-[#CFE5C6] bg-[#EEF7E9] text-[#163829]'
                  : 'border border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              {isFresh ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[#4D7C0F]" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              )}
              <span>{freshnessDisplay}</span>
            </span>
          </div>
          <p className="mt-1 font-mono text-xs text-[#112A1F]/50">
            class_name: {result.class_name}
          </p>
        </div>

        <div className="text-left sm:text-right">
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#112A1F]/55">
            Top-class model probability
          </span>
          <p className="mt-0.5 font-mono text-3xl font-semibold tabular-nums text-[#112A1F]">
            {formatPercent(result.confidence)}
          </p>
        </div>
      </div>

      {/* Model probability visualization */}
      <div className="mt-5">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F2F0EA]">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isFresh ? 'bg-[#65A30D]' : 'bg-amber-600'
            }`}
            style={{ width: `${Math.min(100, Math.max(0, result.confidence * 100))}%` }}
          />
        </div>
      </div>

      <p className="mt-3 rounded-lg bg-[#F8F7F4] px-3.5 py-3 text-xs leading-relaxed text-[#112A1F]/70">
        {runnerUp && scoreGap !== null ? (
          <>
            The leading score is {scoreGap.toFixed(1)} percentage points above{' '}
            {runnerUp.fruit} {formatTitleCase(runnerUp.freshness)}. A smaller gap means
            less separation between the top classes. These model probabilities are
            not calibrated chances that a label is correct.
          </>
        ) : (
          'These model probabilities are not calibrated chances that a label is correct.'
        )}
      </p>

      {/* Top 3 Ranked Predictions */}
      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#112A1F]/65">
            Top 3 Model Scores
          </h4>
          <span className="font-mono text-[11px] text-[#112A1F]/50">
            {rankedAll.length} supported classes
          </span>
        </div>

        <ol className="mt-3 space-y-2.5">
          {topThree.map((item, idx) => {
            const itemFresh = item.freshness === 'fresh';
            return (
              <li
                key={item.className}
                className="rounded-xl border border-[#E4E2DC] bg-[#F8F7F4]/75 px-4 py-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#112A1F]/8 font-mono text-[11px] font-semibold text-[#112A1F]">
                      {idx + 1}
                    </span>
                    <span className="truncate text-sm font-medium text-[#112A1F]">
                      {item.fruit}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        itemFresh
                          ? 'bg-[#EEF7E9] text-[#163829]'
                          : 'bg-amber-100/70 text-amber-900'
                      }`}
                    >
                      {formatTitleCase(item.freshness)}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-medium tabular-nums text-[#112A1F]">
                    {formatPercent(item.probability)}
                  </span>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4E2DC]/70">
                  <div
                    className={`h-full rounded-full ${
                      idx === 0
                        ? itemFresh
                          ? 'bg-[#65A30D]'
                          : 'bg-amber-600'
                        : 'bg-[#112A1F]/35'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.max(0, item.probability * 100))}%`,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Expandable Full 16-Class Distribution */}
      {rankedAll.length > 3 && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setShowAllClasses((prev) => !prev)}
            aria-expanded={showAllClasses}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#163829] underline-offset-4 hover:underline"
          >
            <span>
              {showAllClasses
                ? 'Hide full class distribution'
                : `View all ${rankedAll.length} class probabilities`}
            </span>
            {showAllClasses ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          {showAllClasses && (
            <div className="mt-3 grid grid-cols-1 gap-1.5 rounded-xl border border-[#E4E2DC] bg-[#F8F7F4] p-3 sm:grid-cols-2">
              {rankedAll.map((item) => (
                <div
                  key={item.className}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate font-mono text-[#112A1F]/80">
                    {item.className}
                  </span>
                  <span className="ml-2 font-mono font-medium tabular-nums text-[#112A1F]">
                    {formatPercent(item.probability)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Disclaimer + Analyze Another */}
      <div className="mt-6 flex flex-col gap-4 border-t border-[#E4E2DC] pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-xs leading-relaxed text-[#112A1F]/60">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#163829]" aria-hidden="true" />
          <span>
            Visual surface estimate only. It cannot detect internal spoilage, pathogens, or toxins, or certify food safety.
          </span>
        </p>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#D7D4CC] bg-white px-4 py-2 text-xs font-semibold text-[#112A1F] transition-colors hover:bg-[#F2F0EA]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Analyze Another Image</span>
        </button>
      </div>
    </section>
  );
}
