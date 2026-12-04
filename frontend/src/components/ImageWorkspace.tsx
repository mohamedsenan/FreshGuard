import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  FolderOpen,
  ImagePlus,
  Loader2,
  RefreshCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { formatFileSize, validateImageFile } from '../utils/fileValidation';

interface ImageWorkspaceProps {
  selectedFile: File | null;
  previewUrl: string | null;
  isAnalyzing: boolean;
  validationError: string | null;
  onFileSelect: (file: File) => void;
  onValidationError: (message: string | null) => void;
  onClearFile: () => void;
  onAnalyze: () => void;
}

const ANALYSIS_STEPS = [
  'Uploading image payload…',
  'Extracting 24-bin HSV histogram…',
  'Scoring 16 fruit & freshness classes…',
];

export function ImageWorkspace({
  selectedFile,
  previewUrl,
  isAnalyzing,
  validationError,
  onFileSelect,
  onValidationError,
  onClearFile,
  onAnalyze,
}: ImageWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!previewUrl) {
      setDimensions(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) {
        setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setDimensions(null);
      }
    };
    img.src = previewUrl;

    return () => {
      cancelled = true;
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!isAnalyzing) {
      setStepIndex(0);
      return;
    }

    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % ANALYSIS_STEPS.length);
    }, 1100);

    return () => window.clearInterval(timer);
  }, [isAnalyzing]);

  const handleIncomingFile = (file: File | undefined | null) => {
    if (!file || isAnalyzing) {
      return;
    }
    const result = validateImageFile(file);
    if (!result.valid) {
      onValidationError(result.error ?? 'Invalid image file.');
      return;
    }
    onValidationError(null);
    onFileSelect(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (isAnalyzing) {
      return;
    }
    const file = event.dataTransfer.files?.[0];
    handleIncomingFile(file);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isAnalyzing && !isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const openFilePicker = () => {
    if (isAnalyzing) return;
    fileInputRef.current?.click();
  };

  const openCameraCapture = () => {
    if (isAnalyzing) return;
    cameraInputRef.current?.click();
  };

  return (
    <div className="rounded-2xl border border-[#E4E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(17,42,31,0.04),0_12px_32px_-12px_rgba(17,42,31,0.08)] sm:p-7">
      {/* Hidden inputs for file browse and mobile camera capture */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Browse fruit image files"
        onChange={(e) => {
          handleIncomingFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        aria-label="Capture fruit photo with camera"
        onChange={(e) => {
          handleIncomingFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {!selectedFile || !previewUrl ? (
        <div
          role="region"
          aria-label="Image upload dropzone"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-all duration-200 ${
            isDragging
              ? 'border-[#65A30D] bg-[#F2F7F0]'
              : 'border-[#D7D4CC] bg-[#F8F7F4]/70 hover:border-[#1E4634]/40 hover:bg-[#F8F7F4]'
          }`}
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E4E2DC] bg-white text-[#163829] shadow-xs">
            <ImagePlus className="h-6 w-6" aria-hidden="true" />
          </div>

          <h2 className="font-serif text-xl font-medium text-[#112A1F]">
            Drop a fruit image to inspect
          </h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#112A1F]/65">
            Drag and drop a clear photo, browse your device, or use the camera
            option on a supported mobile browser.
          </p>

          <div className="mt-6 flex w-full max-w-sm flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={openFilePicker}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#112A1F] px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#1E4634]"
            >
              <FolderOpen className="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
              <span>Browse Files</span>
            </button>

            <button
              type="button"
              onClick={openCameraCapture}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#D7D4CC] bg-white px-5 py-2.5 text-sm font-medium text-[#112A1F] transition-colors hover:bg-[#F2F0EA]"
            >
              <Camera className="h-4 w-4 text-[#163829]" aria-hidden="true" />
              <span>Capture Photo</span>
            </button>
          </div>

          <p className="mt-5 font-mono text-[11px] text-[#112A1F]/50">
            JPEG, PNG, WebP, BMP, GIF, TIFF · Max 10 MiB
          </p>
          <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#112A1F]/50">
            If your browser does not offer camera capture or denies access, choose Browse Files instead.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Preview Frame */}
          <div className="relative overflow-hidden rounded-xl border border-[#E4E2DC] bg-[#F2F0EA]">
            <div className="flex max-h-[340px] min-h-[220px] items-center justify-center bg-[#112A1F]/[0.03] p-3">
              <img
                src={previewUrl}
                alt={`Preview of ${selectedFile.name}`}
                className="max-h-[316px] w-auto max-w-full rounded-lg object-contain shadow-xs"
              />
            </div>

            {isAnalyzing && (
              <div
                aria-live="polite"
                className="absolute inset-0 flex flex-col items-center justify-center bg-[#112A1F]/70 px-6 text-center text-white backdrop-blur-[2px]"
              >
                <Loader2 className="h-8 w-8 animate-spin text-[#A3E635]" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium tracking-wide">
                  {ANALYSIS_STEPS[stepIndex]}
                </p>
                <div className="mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-white/20">
                  <div className="animate-progress-indeterminate h-full w-2/5 rounded-full bg-[#A3E635]" />
                </div>
              </div>
            )}
          </div>

          {/* File Metadata + Replace / Remove */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E2DC] bg-[#F8F7F4] px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[#112A1F]">
                {selectedFile.name}
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#112A1F]/60">
                {formatFileSize(selectedFile.size)}
                {dimensions ? ` · ${dimensions.width} × ${dimensions.height}px` : ''}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openFilePicker}
                disabled={isAnalyzing}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D7D4CC] bg-white px-3 py-1.5 text-xs font-medium text-[#112A1F] transition-colors hover:bg-[#F2F0EA] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Replace</span>
              </button>

              <button
                type="button"
                onClick={onClearFile}
                disabled={isAnalyzing}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E4E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#112A1F]/75 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          </div>

          {/* Primary Action */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onAnalyze}
              disabled={isAnalyzing}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#112A1F] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#1E4634] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#A3E635]" aria-hidden="true" />
                  <span>Analyzing Image…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
                  <span>Analyze Freshness</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={openCameraCapture}
              disabled={isAnalyzing}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D7D4CC] bg-white px-4 py-3 text-sm font-medium text-[#112A1F] transition-colors hover:bg-[#F2F0EA] disabled:cursor-not-allowed disabled:opacity-50 sm:hidden"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Retake Photo</span>
            </button>
          </div>
        </div>
      )}

      {/* Validation Error Alert */}
      {validationError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-950"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>{validationError}</p>
        </div>
      )}
    </div>
  );
}
