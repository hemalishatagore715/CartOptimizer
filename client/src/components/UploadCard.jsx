import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { formatFileSize } from '../utils/format.js';
import { DEFAULT_MAX_UPLOAD_MB, validateScreenshotFile } from '../utils/validation.js';
import { StatusBanner } from './StatusBanner.jsx';

export function UploadCard({
  selectedFile,
  previewUrl,
  hasExtractedCurrentFile,
  onFileSelect,
  onClearFile,
  onExtract,
  isExtracting,
  extractionError,
  onDismissError,
  onLoadDemo,
  onStartManual,
  maxUploadMb = DEFAULT_MAX_UPLOAD_MB,
  sarvamConfigured,
  resetCounter,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState(null);

  useEffect(() => {
    setLocalError(null);
    setIsDragging(false);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }, [resetCounter]);

  const handleCandidateFile = (file) => {
    setLocalError(null);
    onDismissError?.();
    const error = validateScreenshotFile(file, maxUploadMb);
    if (error) {
      setLocalError(error);
      return;
    }
    onFileSelect(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      handleCandidateFile(file);
    }
  };

  const handleInputChange = (event) => {
    const file = event.target?.files?.[0];
    if (file) {
      handleCandidateFile(file);
    }
    event.target.value = '';
  };

  return (
    <section className="surface-card p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-navy-900">
          Cart screenshot
        </h2>
        <span className="text-[11px] font-medium text-ink-muted">PNG, JPG · max {maxUploadMb} MB</span>
      </div>

      {!previewUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`mt-4 flex flex-col items-center justify-center rounded-control border border-dashed px-5 py-8 text-center transition-colors duration-150 ${
            isDragging
              ? 'border-brand-600 bg-brand-50'
              : 'border-line-strong bg-surface-muted hover:border-ink-subtle'
          }`}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-control border border-line bg-surface text-ink-secondary shadow-control">
            <UploadCloud className="h-4.5 w-4.5" strokeWidth={1.75} />
          </div>
          <p className="mt-3 text-[13px] font-medium text-navy-900">
            Drop your checkout screenshot here
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            We extract totals, fees, and fee-waiver thresholds automatically.
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="btn-primary mt-4 h-9 px-4 text-xs"
          >
            Choose File
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,.png,.jpg,.jpeg"
            onChange={handleInputChange}
            className="hidden"
          />
        </div>
      ) : (
        <div className="mt-4 space-y-3.5">
          <div className="overflow-hidden rounded-control border border-line bg-surface-subtle">
            <img
              src={previewUrl}
              alt="Cart screenshot preview"
              className="mx-auto max-h-56 w-full object-contain p-2.5"
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-control border border-line bg-surface-muted px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-navy-900">
                {selectedFile?.name || 'cart-screenshot.png'}
              </p>
              <p className="text-[11px] text-ink-muted">
                {selectedFile ? formatFileSize(selectedFile.size) : 'Saved in session'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                disabled={isExtracting}
                onClick={() => inputRef.current?.click()}
                className="btn-secondary h-7 px-2.5 text-[11px]"
              >
                Replace
              </button>
              <button
                type="button"
                disabled={isExtracting}
                onClick={onClearFile}
                className="inline-flex h-7 w-7 items-center justify-center rounded-control border border-line bg-surface text-ink-muted transition-colors hover:border-danger-200 hover:bg-danger-50 hover:text-danger-600 disabled:opacity-50"
                aria-label="Remove screenshot"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
              <input
                ref={inputRef}
                type="file"
                accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                onChange={handleInputChange}
                className="hidden"
              />
            </div>
          </div>

          {hasExtractedCurrentFile && !isExtracting && (
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-brand-700">
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} />
              <span>Details extracted. Review or edit below — no need to re-scan.</span>
            </p>
          )}

          <button
            type="button"
            disabled={isExtracting || !selectedFile}
            onClick={onExtract}
            className={
              hasExtractedCurrentFile
                ? 'btn-secondary h-10 w-full text-[13px]'
                : 'btn-primary h-10 w-full text-[13px]'
            }
          >
            {isExtracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Extracting cart details…</span>
              </>
            ) : (
              <span>{hasExtractedCurrentFile ? 'Re-extract Details' : 'Extract Details'}</span>
            )}
          </button>

          {!isExtracting && sarvamConfigured === false && (
            <p className="text-[11px] text-caution-700">
              Live extraction is unavailable on this server. Use Manual or Demo Cart below.
            </p>
          )}
        </div>
      )}

      {localError && (
        <div className="mt-3.5">
          <StatusBanner
            variant="error"
            message={localError}
            onDismiss={() => setLocalError(null)}
          />
        </div>
      )}

      {extractionError && (
        <div className="mt-3.5">
          <StatusBanner
            variant="error"
            title="Extraction failed"
            message={extractionError}
            onDismiss={onDismissError}
          />
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-4">
        <span className="text-xs text-ink-muted">No screenshot handy?</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onStartManual}
            className="btn-secondary h-8 px-3 text-xs"
          >
            Manual
          </button>
          <button
            type="button"
            onClick={onLoadDemo}
            className="btn-ghost h-8 border border-brand-200 bg-brand-50 px-3 text-xs font-medium text-brand-700 hover:bg-brand-100 hover:text-brand-800"
          >
            Demo Cart
          </button>
        </div>
      </div>
    </section>
  );
}
