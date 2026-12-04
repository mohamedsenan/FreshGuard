import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { Footer } from './components/Footer';
import { ImageWorkspace } from './components/ImageWorkspace';
import { Navbar, type BackendStatus } from './components/Navbar';
import { PredictionResult } from './components/PredictionResult';
import { SupportingSections } from './components/SupportingSections';
import { ApiRequestError, checkHealth, predictFreshness } from './services/api';
import type { HealthResponse, PredictionResponse } from './types/api';

const HERO_HIGHLIGHTS = [
  '8 supported fruit varieties across 16 fresh/rotten classes',
  'Top-3 ranked predictions from full class probability distribution',
  'Direct FastAPI integration with strict client-side validation',
];

export function App() {
  const [backendStatus, setBackendStatus] = useState<BackendStatus>('checking');
  const [health, setHealth] = useState<HealthResponse | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [apiError, setApiError] = useState<{
    message: string;
    isNetworkError?: boolean;
  } | null>(null);

  const analyzeAbortRef = useRef<AbortController | null>(null);

  const refreshHealth = useCallback(async () => {
    setBackendStatus('checking');
    try {
      const data = await checkHealth();
      setHealth(data);
      setBackendStatus(data.model_loaded ? 'ready' : 'degraded');
    } catch {
      setHealth(null);
      setBackendStatus('offline');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal)
      .then((data) => {
        setHealth(data);
        setBackendStatus(data.model_loaded ? 'ready' : 'degraded');
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setHealth(null);
        setBackendStatus('offline');
      });

    return () => controller.abort();
  }, []);

  // Revoke object URLs when file changes or component unmounts
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileSelect = (file: File) => {
    const nextUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(nextUrl);
    setResult(null);
    setApiError(null);
    setValidationError(null);
  };

  const handleClearFile = () => {
    if (isAnalyzing) return;
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setApiError(null);
    setValidationError(null);
  };

  const handleAnalyze = async () => {
    if (!selectedFile || isAnalyzing) {
      return;
    }

    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;

    setIsAnalyzing(true);
    setApiError(null);

    try {
      const prediction = await predictFreshness(selectedFile, controller.signal);
      setResult(prediction);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      if (err instanceof ApiRequestError) {
        setApiError({
          message: err.message,
          isNetworkError: err.isNetworkError,
        });
      } else {
        setApiError({
          message: 'An unexpected error occurred while analyzing the image.',
        });
      }
      setResult(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7F4] text-[#112A1F]">
      <a
        href="#analyzer"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#112A1F] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to image analyzer
      </a>

      <Navbar
        status={backendStatus}
        health={health}
        onRefreshHealth={refreshHealth}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8">
        {/* Hero + Main Image Analysis Workspace */}
        <section
          id="analyzer"
          aria-labelledby="hero-heading"
          className="scroll-mt-24 pb-16"
        >
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Editorial Value Proposition */}
            <div className="lg:col-span-5 lg:pt-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D9E5D6] bg-[#F2F7F0] px-3 py-1 text-xs font-medium text-[#163829]">
                <Sparkles className="h-3.5 w-3.5 text-[#4D7C0F]" aria-hidden="true" />
                <span>FreshGuard V1 · Visual Produce Triage</span>
              </div>

              <h1
                id="hero-heading"
                className="mt-5 font-serif text-4xl font-medium leading-[1.12] tracking-tight text-[#112A1F] sm:text-5xl"
              >
                Inspect fruit freshness with{' '}
                <span className="italic text-[#1E4634]">calibrated</span> clarity.
              </h1>

              <p className="mt-5 text-base leading-relaxed text-[#112A1F]/72">
                Upload or capture a photo of produce to classify fruit type, freshness
                state, and ranked class probabilities in seconds using our FastAPI
                inference engine.
              </p>

              <ul className="mt-7 space-y-3">
                {HERO_HIGHLIGHTS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#112A1F]/80">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#112A1F] text-[#A3E635]">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 rounded-xl border border-[#E4E2DC] bg-[#F2F0EA]/70 px-4 py-3.5 text-xs leading-relaxed text-[#112A1F]/70">
                <span className="font-semibold text-[#112A1F]">Capture tip:</span>{' '}
                Center a single fruit in even, natural lighting against a neutral
                background for the cleanest HSV color distribution.
              </div>
            </div>

            {/* Interactive Analysis Workspace */}
            <div className="space-y-5 lg:col-span-7">
              <ImageWorkspace
                selectedFile={selectedFile}
                previewUrl={previewUrl}
                isAnalyzing={isAnalyzing}
                validationError={validationError}
                onFileSelect={handleFileSelect}
                onValidationError={setValidationError}
                onClearFile={handleClearFile}
                onAnalyze={handleAnalyze}
              />

              <PredictionResult
                result={result}
                error={apiError}
                isAnalyzing={isAnalyzing}
                onReset={handleClearFile}
                onRetry={handleAnalyze}
              />
            </div>
          </div>
        </section>

        <SupportingSections />
      </main>

      <Footer />
    </div>
  );
}

export default App;
