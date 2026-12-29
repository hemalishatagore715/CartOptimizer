import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { CalculationBreakdown } from './components/CalculationBreakdown.jsx';
import { ExtractionReview } from './components/ExtractionReview.jsx';
import { Header } from './components/Header.jsx';
import { RecommendationHero } from './components/RecommendationHero.jsx';
import { SpendingChart } from './components/SpendingChart.jsx';
import { StatusBanner } from './components/StatusBanner.jsx';
import { UploadCard } from './components/UploadCard.jsx';
import {
  extractCartScreenshot,
  fetchDemoCart,
  fetchHealth,
  optimizeCartRequest,
} from './services/api.js';
import {
  clearCartSession,
  dataUrlToFile,
  fileToDataUrl,
  loadCartSession,
  saveCartSession,
} from './utils/sessionStorage.js';
import {
  DEFAULT_MAX_UPLOAD_MB,
  EMPTY_CONFIRMATIONS,
  EMPTY_FORM_FIELDS,
  fieldsFromApiToForm,
  formToOptimizationCart,
  isIncompleteDecimalInput,
} from './utils/validation.js';

const ALL_FEE_FIELDS = ['deliveryCharge', 'handlingCharge', 'surgeCharge', 'otherFees'];

function computePrimaryFeeKeys(apiFields = {}) {
  const keys = [];
  for (const field of ALL_FEE_FIELDS) {
    if (apiFields[field] !== null && apiFields[field] !== undefined) {
      keys.push(field);
    }
  }
  if (Number(apiFields.surgeWaiverThreshold || 0) > 0 && !keys.includes('surgeCharge')) {
    keys.push('surgeCharge');
  }
  if (Number(apiFields.freeDeliveryThreshold || 0) > 0 && !keys.includes('deliveryCharge')) {
    keys.push('deliveryCharge');
  }
  return keys;
}

function computeDetectedOfferKeys(apiFields = {}) {
  const keys = [];
  if (Number(apiFields.surgeWaiverThreshold || 0) > 0) {
    keys.push('surge_waiver');
  }
  if (Number(apiFields.freeDeliveryThreshold || 0) > 0) {
    keys.push('free_delivery');
  }
  return keys;
}

function EmptyDashboardState({ onLoadDemo }) {
  return (
    <section className="surface-card flex min-h-[340px] flex-col justify-between p-6 sm:p-8">
      <div>
        <span className="eyebrow">Checkout comparison</span>
        <h2 className="mt-2.5 max-w-md text-[24px] font-semibold leading-snug tracking-[-0.025em] text-navy-900 sm:text-[26px]">
          Checkout now, or add items to waive a fee?
        </h2>
        <p className="mt-2.5 max-w-lg text-sm leading-6 text-ink-secondary">
          Upload a checkout screenshot or enter your bill manually to compare actual total outflow.
          We separate extra items bought from real money saved.
        </p>

        <div className="mt-7 grid grid-cols-1 gap-4 border-t border-line-subtle pt-6 sm:grid-cols-3">
          {[
            { num: '01', title: 'Extract details', body: 'Read totals, fees, and offer thresholds.' },
            { num: '02', title: 'Confirm rules', body: 'Verify which subtotal unlocks the waiver.' },
            { num: '03', title: 'Compare total', body: 'See the lower-cost option immediately.' },
          ].map((item) => (
            <div key={item.num}>
              <span className="text-[11px] font-semibold tabular-nums text-brand-700">
                {item.num}
              </span>
              <p className="mt-1 text-[13px] font-medium text-navy-900">{item.title}</p>
              <p className="mt-0.5 text-xs leading-5 text-ink-muted">{item.body}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle pt-5">
        <p className="text-xs text-ink-muted tabular-nums">
          Sample cart: ₹189 items, ₹14 handling, ₹30 surge (₹233) vs ₹499 waiver
        </p>
        <button type="button" onClick={onLoadDemo} className="btn-primary h-9 px-4 text-xs">
          <span>Load Demo Cart</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}

export default function App() {
  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [screenshotMeta, setScreenshotMeta] = useState(null);
  const [hasExtractedCurrentFile, setHasExtractedCurrentFile] = useState(false);

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionError, setExtractionError] = useState(null);

  const [showReview, setShowReview] = useState(false);
  // Single canonical source of truth: 'screenshot' | 'manual' | 'demo' | null
  const [sourceMode, setSourceMode] = useState(null);
  const [fieldWarnings, setFieldWarnings] = useState([]);
  // Frozen layout arrays so typing never moves an input between sections.
  const [primaryFeeKeys, setPrimaryFeeKeys] = useState([]);
  const [detectedOfferKeys, setDetectedOfferKeys] = useState([]);

  const [formFields, setFormFields] = useState(EMPTY_FORM_FIELDS);
  const [confirmations, setConfirmations] = useState(EMPTY_CONFIRMATIONS);

  // Validation triggers on blur or Calculate click — never mid-keystroke.
  const [touchedFields, setTouchedFields] = useState(() => new Set());
  const [focusedField, setFocusedField] = useState(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [resetCounter, setResetCounter] = useState(0);

  const [isCalculating, setIsCalculating] = useState(false);
  const [optimization, setOptimization] = useState(null);
  const [optimizeError, setOptimizeError] = useState(null);
  const [selectedScenarioId, setSelectedScenarioId] = useState(null);

  const blobUrlRef = useRef(null);
  const hydratedRef = useRef(false);

  const revokeBlobPreview = useCallback(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, []);

  // 1. Restore sessionStorage state once on mount.
  useEffect(() => {
    const saved = loadCartSession();
    if (saved) {
      if (saved.screenshot?.dataUrl) {
        const restoredFile = dataUrlToFile(
          saved.screenshot.dataUrl,
          saved.screenshot.name,
          saved.screenshot.type
        );
        setSelectedFile(restoredFile);
        setPreviewUrl(saved.screenshot.dataUrl);
        setScreenshotMeta(saved.screenshot);
      }
      if (saved.formFields) {
        setFormFields({ ...EMPTY_FORM_FIELDS, ...saved.formFields });
      }
      if (saved.confirmations) {
        setConfirmations({ ...EMPTY_CONFIRMATIONS, ...saved.confirmations });
      }
      setPrimaryFeeKeys(saved.primaryFeeKeys || []);
      setDetectedOfferKeys(saved.detectedOfferKeys || []);
      setFieldWarnings(saved.fieldWarnings || []);
      setSourceMode(saved.sourceMode ?? null);
      setShowReview(Boolean(saved.showReview));
      setHasExtractedCurrentFile(Boolean(saved.hasExtractedCurrentFile));
      setOptimization(saved.optimization || null);
      setSelectedScenarioId(saved.selectedScenarioId || null);
    }
    hydratedRef.current = true;
  }, []);

  // 2. Persist cart state cleanly to sessionStorage whenever meaningful state changes.
  useEffect(() => {
    if (!hydratedRef.current) return;

    const hasMeaningfulState =
      showReview || Boolean(screenshotMeta) || Boolean(optimization) || sourceMode !== null;

    if (!hasMeaningfulState) {
      clearCartSession();
      return;
    }

    saveCartSession({
      showReview,
      sourceMode,
      hasExtractedCurrentFile,
      fieldWarnings,
      primaryFeeKeys,
      detectedOfferKeys,
      formFields,
      confirmations,
      optimization,
      selectedScenarioId,
      screenshot: screenshotMeta,
    });
  }, [
    showReview,
    sourceMode,
    hasExtractedCurrentFile,
    fieldWarnings,
    primaryFeeKeys,
    detectedOfferKeys,
    formFields,
    confirmations,
    optimization,
    selectedScenarioId,
    screenshotMeta,
  ]);

  // 3. Check backend readiness on mount.
  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((data) => {
        if (active) {
          setHealth(data);
          setHealthError(false);
        }
      })
      .catch(() => {
        if (active) {
          setHealthError(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      revokeBlobPreview();
    };
  }, [revokeBlobPreview]);

  // Compute raw validation errors; display only for blurred or submitted fields.
  const { fieldErrors: rawFieldErrors } = useMemo(
    () => formToOptimizationCart(formFields),
    [formFields]
  );

  const visibleFieldErrors = useMemo(() => {
    const filtered = {};
    for (const [key, message] of Object.entries(rawFieldErrors)) {
      if (submitAttempted) {
        filtered[key] = message;
      } else if (
        focusedField !== key &&
        touchedFields.has(key) &&
        !isIncompleteDecimalInput(formFields[key])
      ) {
        filtered[key] = message;
      }
    }
    return filtered;
  }, [rawFieldErrors, touchedFields, focusedField, submitAttempted, formFields]);

  // Only show the reconciliation mismatch notice on Calculate click (never shifting
  // page height while the user is still filling out fees across fields).
  const showMismatchWarning = submitAttempted;

  const handleFileSelect = (file) => {
    revokeBlobPreview();
    const nextUrl = URL.createObjectURL(file);
    blobUrlRef.current = nextUrl;

    setSelectedFile(file);
    setPreviewUrl(nextUrl);
    setHasExtractedCurrentFile(false);
    setExtractionError(null);
    setOptimizeError(null);
    setOptimization(null);
    setSelectedScenarioId(null);
    setShowReview(false);
    setSourceMode(null);
    setFieldWarnings([]);
    setPrimaryFeeKeys([]);
    setDetectedOfferKeys([]);
    setFormFields({ ...EMPTY_FORM_FIELDS });
    setConfirmations({ ...EMPTY_CONFIRMATIONS });
    setTouchedFields(new Set());
    setFocusedField(null);
    setSubmitAttempted(false);

    fileToDataUrl(file)
      .then((dataUrl) => {
        if (blobUrlRef.current !== nextUrl) return;
        setScreenshotMeta(
          dataUrl ? { name: file.name, type: file.type, size: file.size, dataUrl } : null
        );
      })
      .catch(() => {
        if (blobUrlRef.current === nextUrl) {
          setScreenshotMeta(null);
        }
      });
  };

  const handleClearFile = () => {
    revokeBlobPreview();
    setSelectedFile(null);
    setPreviewUrl(null);
    setScreenshotMeta(null);
    setHasExtractedCurrentFile(false);
    setExtractionError(null);
    if (sourceMode === 'screenshot') {
      setOptimization(null);
      setSelectedScenarioId(null);
      setShowReview(false);
      setSourceMode(null);
      setFieldWarnings([]);
      setPrimaryFeeKeys([]);
      setDetectedOfferKeys([]);
      setFormFields({ ...EMPTY_FORM_FIELDS });
      setConfirmations({ ...EMPTY_CONFIRMATIONS });
      setTouchedFields(new Set());
      setFocusedField(null);
      setSubmitAttempted(false);
    }
  };

  const runOptimization = async (fieldsToRun, confirmationsToRun, modeOverride) => {
    const activeMode = modeOverride ?? sourceMode;
    const { cart, fieldErrors: localErrors } = formToOptimizationCart(fieldsToRun);
    if (Object.keys(localErrors).length > 0) {
      setSubmitAttempted(true);
      setOptimization(null);
      return;
    }

    setIsCalculating(true);
    setOptimizeError(null);
    try {
      const result = await optimizeCartRequest({
        cart,
        confirmations: confirmationsToRun,
      });
      setOptimization({ ...result, resultSourceMode: activeMode });
      setSelectedScenarioId(result?.scenarioB?.id || null);
    } catch (err) {
      setOptimizeError(err.message || 'Could not calculate recommendation.');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleExtract = async () => {
    if (!selectedFile) return;

    setIsExtracting(true);
    setExtractionError(null);
    setOptimizeError(null);

    try {
      const data = await extractCartScreenshot(selectedFile);
      const nextFields = fieldsFromApiToForm(data.fields);
      const nextPrimaryFees = computePrimaryFeeKeys(data.fields);
      const nextDetectedOffers = computeDetectedOfferKeys(data.fields);

      setSourceMode('screenshot');
      setHasExtractedCurrentFile(true);
      setFieldWarnings(data.fieldWarnings || []);
      setPrimaryFeeKeys(nextPrimaryFees);
      setDetectedOfferKeys(nextDetectedOffers);
      setFormFields(nextFields);
      setConfirmations({ ...EMPTY_CONFIRMATIONS });
      setTouchedFields(new Set());
      setFocusedField(null);
      setSubmitAttempted(false);
      setOptimization(null);
      setSelectedScenarioId(null);
      setShowReview(true);

      const hasAnyOffer = nextDetectedOffers.length > 0;
      const hasTotals =
        data.fields?.grandTotal !== null &&
        data.fields?.grandTotal !== undefined &&
        (data.fields?.discountedItemsTotal !== null || data.fields?.originalItemsTotal !== null);

      if (!hasAnyOffer && hasTotals) {
        await runOptimization(nextFields, { ...EMPTY_CONFIRMATIONS }, 'screenshot');
      }
    } catch (err) {
      setExtractionError(err.message || 'Extraction failed. Please try again or use Demo Cart.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleLoadDemo = async () => {
    setExtractionError(null);
    setOptimizeError(null);
    revokeBlobPreview();
    setSelectedFile(null);
    setPreviewUrl(null);
    setScreenshotMeta(null);
    setHasExtractedCurrentFile(false);

    try {
      const sample = await fetchDemoCart();
      const nextFields = fieldsFromApiToForm(sample.fields);
      const nextConfirmations = { ...EMPTY_CONFIRMATIONS, ...(sample.confirmations || {}) };

      setSourceMode('demo');
      setFieldWarnings([]);
      setPrimaryFeeKeys(computePrimaryFeeKeys(sample.fields));
      setDetectedOfferKeys(computeDetectedOfferKeys(sample.fields));
      setFormFields(nextFields);
      setConfirmations(nextConfirmations);
      setTouchedFields(new Set());
      setFocusedField(null);
      setSubmitAttempted(false);
      setShowReview(true);

      await runOptimization(nextFields, nextConfirmations, 'demo');
    } catch (err) {
      setOptimizeError(err.message || 'Could not load demo cart.');
    }
  };

  const handleStartManual = () => {
    revokeBlobPreview();
    setSelectedFile(null);
    setPreviewUrl(null);
    setScreenshotMeta(null);
    setHasExtractedCurrentFile(false);
    setExtractionError(null);
    setOptimizeError(null);

    setSourceMode('manual');
    setFieldWarnings([]);
    setPrimaryFeeKeys([...ALL_FEE_FIELDS]);
    setDetectedOfferKeys([]);
    setFormFields({ ...EMPTY_FORM_FIELDS });
    setConfirmations({ ...EMPTY_CONFIRMATIONS });
    setTouchedFields(new Set());
    setFocusedField(null);
    setSubmitAttempted(false);
    setOptimization(null);
    setSelectedScenarioId(null);
    setShowReview(true);
    setResetCounter((c) => c + 1);
  };

  const handleReset = () => {
    revokeBlobPreview();
    clearCartSession();

    setSelectedFile(null);
    setPreviewUrl(null);
    setScreenshotMeta(null);
    setHasExtractedCurrentFile(false);
    setExtractionError(null);

    setSourceMode(null);
    setFieldWarnings([]);
    setPrimaryFeeKeys([]);
    setDetectedOfferKeys([]);
    setFormFields({ ...EMPTY_FORM_FIELDS });
    setConfirmations({ ...EMPTY_CONFIRMATIONS });
    setTouchedFields(new Set());
    setFocusedField(null);
    setSubmitAttempted(false);

    setOptimization(null);
    setOptimizeError(null);
    setSelectedScenarioId(null);
    setShowReview(false);
    setResetCounter((c) => c + 1);
  };

  const handleFieldChange = useCallback((key, value) => {
    setFormFields((prev) => ({ ...prev, [key]: value }));

    if (key === 'surgeWaiverThreshold') {
      const numeric = Number(String(value).replace(/₹|,/g, '').trim());
      if (
        value.trim() === '' ||
        (!isIncompleteDecimalInput(value) && Number.isFinite(numeric) && numeric <= 0)
      ) {
        setConfirmations((prev) => ({
          ...prev,
          surgeThresholdBasis: null,
          surgeWaivedFees: null,
        }));
      }
    }
    if (key === 'freeDeliveryThreshold') {
      const numeric = Number(String(value).replace(/₹|,/g, '').trim());
      if (
        value.trim() === '' ||
        (!isIncompleteDecimalInput(value) && Number.isFinite(numeric) && numeric <= 0)
      ) {
        setConfirmations((prev) => ({
          ...prev,
          deliveryThresholdBasis: null,
          deliveryWaivedFees: null,
        }));
      }
    }

    setOptimization((prev) => (prev ? null : prev));
  }, []);

  const handleFieldFocus = useCallback((key) => {
    setFocusedField(key);
  }, []);

  const handleFieldBlur = useCallback((key) => {
    setFocusedField((prev) => (prev === key ? null : prev));
    setTouchedFields((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }, []);

  const handleConfirmationChange = (key, value) => {
    const nextConfirmations = { ...confirmations, [key]: value };
    setConfirmations(nextConfirmations);
    if (optimization) {
      runOptimization(formFields, nextConfirmations, sourceMode);
    }
  };

  const handleCalculateClick = () => {
    setSubmitAttempted(true);
    runOptimization(formFields, confirmations, sourceMode);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Header
        health={health}
        healthError={healthError}
        onLoadDemo={handleLoadDemo}
        isDemoActive={sourceMode === 'demo'}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {healthError && (
          <div className="mb-5">
            <StatusBanner
              variant="error"
              title="Server offline"
              message="Start the backend server to extract screenshots or run calculations."
            />
          </div>
        )}

        {optimizeError && (
          <div className="mb-5">
            <StatusBanner
              variant="error"
              message={optimizeError}
              onDismiss={() => setOptimizeError(null)}
            />
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-7">
          {/* Left column: Upload + Cart Details */}
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <UploadCard
              selectedFile={selectedFile}
              previewUrl={previewUrl}
              hasExtractedCurrentFile={hasExtractedCurrentFile}
              onFileSelect={handleFileSelect}
              onClearFile={handleClearFile}
              onExtract={handleExtract}
              isExtracting={isExtracting}
              extractionError={extractionError}
              onDismissError={() => setExtractionError(null)}
              onLoadDemo={handleLoadDemo}
              onStartManual={handleStartManual}
              maxUploadMb={health?.sarvam?.maxUploadMb || DEFAULT_MAX_UPLOAD_MB}
              sarvamConfigured={health ? Boolean(health?.sarvam?.configured) : null}
              resetCounter={resetCounter}
            />

            {showReview && (
              <ExtractionReview
                formFields={formFields}
                primaryFeeKeys={primaryFeeKeys}
                detectedOfferKeys={detectedOfferKeys}
                confirmations={confirmations}
                fieldErrors={visibleFieldErrors}
                fieldWarnings={fieldWarnings}
                sourceMode={sourceMode}
                showMismatchWarning={showMismatchWarning}
                onFieldChange={handleFieldChange}
                onFieldFocus={handleFieldFocus}
                onFieldBlur={handleFieldBlur}
                onConfirmationChange={handleConfirmationChange}
                onCalculate={handleCalculateClick}
                onReset={handleReset}
                missingHighlightKeys={optimization?.missingFields || []}
                isCalculating={isCalculating}
                resetCounter={resetCounter}
              />
            )}
          </div>

          {/* Right column: Recommendation Panel */}
          <div className="min-w-0 space-y-5 lg:col-span-7">
            {!optimization && <EmptyDashboardState onLoadDemo={handleLoadDemo} />}

            {optimization?.status === 'invalid_input' && (
              <section className="surface-card animate-fade-up border-l-2 border-l-danger-600 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-danger-600" />
                  <div className="min-w-0">
                    <h2 className="text-[14px] font-semibold text-navy-900">
                      {optimization.explanation.headline}
                    </h2>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-5 text-danger-700">
                      {optimization.errors.map((err, idx) => (
                        <li key={idx}>{err.message}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {optimization?.status === 'needs_confirmation' && (
              <section className="surface-card animate-fade-up border-l-2 border-l-caution-600 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-caution-600" />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[14px] font-semibold text-navy-900">
                      {optimization.explanation.headline}
                    </h2>
                    <ul className="mt-3 space-y-2 text-xs leading-5 text-caution-800">
                      {optimization.confirmationPrompts.map((prompt, idx) => (
                        <li
                          key={idx}
                          className="rounded-control border border-caution-200 bg-caution-50 px-3 py-2"
                        >
                          {prompt.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {optimization?.status === 'complete' && (
              <>
                <RecommendationHero
                  optimization={optimization}
                  sourceMode={sourceMode}
                  selectedScenarioId={selectedScenarioId}
                  onSelectScenario={setSelectedScenarioId}
                />
                <SpendingChart
                  optimization={optimization}
                  selectedScenarioId={selectedScenarioId}
                />
                <CalculationBreakdown optimization={optimization} />
              </>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-3.5 text-center text-[11px] text-ink-muted sm:px-6 lg:px-8">
          Cart Optimizer · Spend smarter at checkout.
        </div>
      </footer>
    </div>
  );
}
