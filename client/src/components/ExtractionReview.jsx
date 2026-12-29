import { useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { formatInr } from '../utils/format.js';
import { FIELD_META, SOURCE_LABELS } from '../utils/validation.js';
import { StatusBanner } from './StatusBanner.jsx';

const FEE_FIELDS = [
  { key: 'delivery', field: 'deliveryCharge', label: 'Delivery charge' },
  { key: 'handling', field: 'handlingCharge', label: 'Handling charge' },
  { key: 'surge', field: 'surgeCharge', label: 'Surge charge' },
  { key: 'other', field: 'otherFees', label: 'Other fees' },
];

const OFFER_DEFS = [
  {
    id: 'surge_waiver',
    title: 'Surge waiver',
    thresholdField: 'surgeWaiverThreshold',
    feeKey: 'surge',
    feeField: 'surgeCharge',
    feeLabel: 'Surge charge',
    basisConfirmKey: 'surgeThresholdBasis',
    waivedConfirmKey: 'surgeWaivedFees',
  },
  {
    id: 'free_delivery',
    title: 'Free delivery',
    thresholdField: 'freeDeliveryThreshold',
    feeKey: 'delivery',
    feeField: 'deliveryCharge',
    feeLabel: 'Delivery charge',
    basisConfirmKey: 'deliveryThresholdBasis',
    waivedConfirmKey: 'deliveryWaivedFees',
  },
];

/**
 * Top-level stable monetary input.
 * Uses type="text" + inputMode="decimal" so mouse-wheel scrolling never changes
 * values, cursor position remains intact, and decimals (e.g. 14.50) edit smoothly.
 * Reserves fixed space for the optional hint and error line to prevent layout shifts.
 */
function MoneyInput({
  fieldKey,
  label,
  value,
  onChange,
  onFocus,
  onBlur,
  error,
  placeholder,
  badge,
  highlightMissing,
}) {
  const isEmpty = value === '' || value === null || value === undefined;

  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex min-h-[18px] items-center justify-between gap-2">
        <label
          htmlFor={`field-${fieldKey}`}
          className="truncate text-xs font-medium text-navy-900"
        >
          {label}
        </label>
        <span
          className={`shrink-0 text-[10px] font-medium leading-none text-ink-muted transition-opacity ${
            badge ? 'opacity-100' : 'pointer-events-none select-none opacity-0'
          }`}
          aria-hidden={!badge}
        >
          {badge || '\u00A0'}
        </span>
      </div>
      <div className="relative">
        <span
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-ink-subtle select-none"
          aria-hidden="true"
        >
          ₹
        </span>
        <input
          id={`field-${fieldKey}`}
          name={fieldKey}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(fieldKey, e.target.value)}
          onFocus={() => onFocus?.(fieldKey)}
          onBlur={() => onBlur?.(fieldKey)}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `error-${fieldKey}` : undefined}
          className={`input-field ${
            error
              ? 'border-danger-600 bg-danger-50/40 focus:border-danger-600 focus:ring-danger-600/15'
              : highlightMissing && isEmpty
                ? 'border-caution-600/60 bg-caution-50/50 focus:border-caution-600 focus:ring-caution-600/15'
                : ''
          }`}
        />
      </div>
      <p
        id={`error-${fieldKey}`}
        className={`mt-1 min-h-[15px] text-[11px] font-medium leading-tight text-danger-600 ${
          error ? 'opacity-100' : 'opacity-0'
        }`}
        aria-live="polite"
      >
        {error || '\u00A0'}
      </p>
    </div>
  );
}

function parseNonNegativeOrZero(raw) {
  if (raw === '' || raw === null || raw === undefined) return 0;
  const cleaned = String(raw).replace(/₹/g, '').replace(/,/g, '').trim();
  if (!/^\d+(?:\.\d{1,4})?$/.test(cleaned)) return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/**
 * Stable offer rule card. Permanently mounted inside either "Detected offers"
 * or "More details (optional)" so typing a threshold never reparents the input.
 */
function OfferRuleCard({
  def,
  originLabel,
  thresholdValue,
  thresholdError,
  onFieldChange,
  onFieldFocus,
  onFieldBlur,
  feeEffectiveValue,
  basisValue,
  onBasisChange,
  waivedFees,
  onToggleFee,
  formFields,
  alwaysShowControls,
}) {
  const thresholdNum = parseNonNegativeOrZero(thresholdValue);
  const hasThreshold = thresholdNum > 0;
  const hasFee = feeEffectiveValue > 0;
  const showControls = alwaysShowControls || hasThreshold;

  const hasOriginal = formFields.originalItemsTotal !== '';
  const hasDiscounted = formFields.discountedItemsTotal !== '';
  const isFeeChecked = Array.isArray(waivedFees) && waivedFees.includes(def.feeKey);
  const isExplicitlyExcluded = Array.isArray(waivedFees) && waivedFees.length === 0;
  const isFullyConfirmed = hasThreshold && hasFee && Boolean(basisValue) && isFeeChecked;
  const needsConfirmation = hasThreshold && hasFee && !isFullyConfirmed && !isExplicitlyExcluded;

  const basisAmountDisplay =
    basisValue === 'original' && hasOriginal
      ? formatInr(parseNonNegativeOrZero(formFields.originalItemsTotal))
      : basisValue === 'discounted' && hasDiscounted
        ? formatInr(parseNonNegativeOrZero(formFields.discountedItemsTotal))
        : null;

  let statusText = null;
  let statusColor = 'text-ink-muted';
  let borderAccent = 'border-line bg-surface-muted';

  if (hasThreshold && !hasFee) {
    statusText = `No ${def.feeLabel.toLowerCase()}`;
  } else if (isFullyConfirmed) {
    statusText = 'Confirmed';
    statusColor = 'text-brand-700';
    borderAccent = 'border-line border-l-2 border-l-brand-600 bg-brand-50/35';
  } else if (isExplicitlyExcluded && hasThreshold && hasFee) {
    statusText = 'Excluded';
    statusColor = 'text-caution-700';
    borderAccent = 'border-line border-l-2 border-l-caution-600 bg-caution-50/50';
  } else if (needsConfirmation) {
    statusText = 'Confirmation needed';
    statusColor = 'text-caution-700';
    borderAccent = 'border-line border-l-2 border-l-caution-600 bg-caution-50/45';
  }

  return (
    <div className={`rounded-control border p-4 transition-colors duration-150 ${borderAccent}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-navy-900">{def.title} threshold</span>
          {originLabel && (
            <span className="text-[10px] font-medium uppercase tracking-[0.04em] text-ink-muted">
              · {originLabel}
            </span>
          )}
        </div>
        {statusText && (
          <span className={`text-[11px] font-medium ${statusColor}`}>{statusText}</span>
        )}
      </div>

      {/* Threshold input stays permanently mounted in this exact grid cell */}
      <div className="grid grid-cols-1 gap-x-3 gap-y-2 sm:grid-cols-2 sm:items-start">
        <MoneyInput
          fieldKey={def.thresholdField}
          label="Minimum cart value"
          value={thresholdValue}
          onChange={onFieldChange}
          onFocus={onFieldFocus}
          onBlur={onFieldBlur}
          error={thresholdError}
          placeholder="e.g. 499"
        />

        {showControls && hasFee ? (
          <div className="min-w-0">
            <p className="mb-1.5 min-h-[18px] text-xs font-medium text-navy-900">Applies to</p>
            <div className="grid h-10 grid-cols-2 gap-0.5 rounded-control border border-line-strong bg-surface-subtle/60 p-[3px]">
              {[
                {
                  value: 'discounted',
                  label: 'Discounted',
                  sub: hasDiscounted
                    ? formatInr(parseNonNegativeOrZero(formFields.discountedItemsTotal))
                    : null,
                },
                {
                  value: 'original',
                  label: 'Original',
                  sub: hasOriginal
                    ? formatInr(parseNonNegativeOrZero(formFields.originalItemsTotal))
                    : null,
                },
              ].map((opt) => {
                const active = basisValue === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onBasisChange(opt.value)}
                    className={`flex flex-col items-center justify-center rounded-[5px] px-1.5 text-[10.5px] font-medium leading-[12px] transition-colors duration-150 ${
                      active
                        ? 'bg-navy-900 text-white shadow-control'
                        : 'text-ink-secondary hover:bg-surface hover:text-navy-900'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {opt.sub && (
                      <span
                        className={`mt-[1px] text-[9.5px] font-normal leading-[11px] tabular-nums ${
                          active ? 'text-white/75' : 'text-ink-muted'
                        }`}
                      >
                        {opt.sub}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="hidden sm:block" />
        )}
      </div>

      {/* Confirmation checkbox appears cleanly below without shifting the threshold input */}
      {showControls && hasFee && (
        <div className="mt-1.5 space-y-2">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-control border border-line bg-surface px-3 py-2.5 text-xs font-medium text-navy-900 transition-colors hover:border-line-strong">
            <input
              type="checkbox"
              checked={isFeeChecked}
              onChange={() => onToggleFee(def.feeKey)}
              className="h-4 w-4 shrink-0 rounded border-line-strong accent-brand-700 focus:ring-brand-600/30"
            />
            <span>
              Waives{' '}
              <span className="font-semibold">
                {def.feeLabel.toLowerCase()} ({formatInr(feeEffectiveValue)})
              </span>{' '}
              only
            </span>
          </label>

          <p
            className={`text-[11px] leading-4 tabular-nums ${
              isFullyConfirmed ? 'text-brand-700' : 'text-caution-700'
            }`}
          >
            {isFullyConfirmed
              ? `Confirmed: reaching ${formatInr(thresholdNum)} on ${basisValue} total${basisAmountDisplay ? ` (${basisAmountDisplay})` : ''} waives ${def.feeLabel.toLowerCase()} (${formatInr(feeEffectiveValue)}).`
              : isExplicitlyExcluded
                ? 'Unchecked — this offer is skipped from comparison. Re-check the box to include it.'
                : 'Apps vary on whether thresholds use discounted or MRP totals, so please confirm before calculating.'}
          </p>
        </div>
      )}

      {showControls && !hasFee && (
        <p className="mt-1 text-[11px] leading-4 text-ink-muted">
          {hasThreshold
            ? `Enter a ${def.feeLabel.toLowerCase()} above ₹0 to evaluate this waiver.`
            : `Leave blank if no ${def.title.toLowerCase()} offer applies.`}
        </p>
      )}
    </div>
  );
}

export function ExtractionReview({
  formFields,
  primaryFeeKeys,
  detectedOfferKeys,
  confirmations,
  fieldErrors,
  fieldWarnings,
  sourceMode,
  showMismatchWarning,
  onFieldChange,
  onFieldFocus,
  onFieldBlur,
  onConfirmationChange,
  onCalculate,
  onReset,
  missingHighlightKeys,
  isCalculating,
  resetCounter,
}) {
  const [showOtherFees, setShowOtherFees] = useState(false);
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  useEffect(() => {
    setShowOtherFees(false);
    setShowMoreDetails(false);
  }, [resetCounter]);

  const missingSet = new Set(missingHighlightKeys || []);
  const primaryFeeSet = new Set(primaryFeeKeys || []);
  const detectedOfferSet = new Set(detectedOfferKeys || []);

  // Stable fee placement: never changes while typing.
  const primaryFees = FEE_FIELDS.filter((f) => primaryFeeSet.has(f.field));
  const secondaryFees = FEE_FIELDS.filter((f) => !primaryFeeSet.has(f.field));

  // Stable offer placement: detected vs manual.
  const detectedOffers = OFFER_DEFS.filter((o) => detectedOfferSet.has(o.id));
  const manualOffers = OFFER_DEFS.filter((o) => !detectedOfferSet.has(o.id));

  // Reconciliation check (only shown after Calculate click).
  const subtotalRaw =
    formFields.discountedItemsTotal !== ''
      ? formFields.discountedItemsTotal
      : formFields.originalItemsTotal;
  const subtotalNum = subtotalRaw !== '' ? parseNonNegativeOrZero(subtotalRaw) : null;
  const grandTotalNum =
    formFields.grandTotal !== '' ? parseNonNegativeOrZero(formFields.grandTotal) : null;
  const totalEffectiveFees = FEE_FIELDS.reduce(
    (sum, fee) => sum + parseNonNegativeOrZero(formFields[fee.field]),
    0
  );
  const liveCalculatedTotal =
    subtotalNum !== null && subtotalRaw !== ''
      ? Math.round((subtotalNum + totalEffectiveFees + Number.EPSILON) * 100) / 100
      : null;
  const liveDiff =
    liveCalculatedTotal !== null && grandTotalNum !== null
      ? Math.round((grandTotalNum - liveCalculatedTotal + Number.EPSILON) * 100) / 100
      : 0;
  const hasMismatch =
    showMismatchWarning &&
    liveCalculatedTotal !== null &&
    grandTotalNum !== null &&
    Math.abs(liveDiff) > 0.01;

  const pendingOfferCount = OFFER_DEFS.filter((def) => {
    const t = parseNonNegativeOrZero(formFields[def.thresholdField]);
    const fee = parseNonNegativeOrZero(formFields[def.feeField]);
    if (t <= 0 || fee <= 0) return false;
    const basis = confirmations[def.basisConfirmKey] ?? confirmations.thresholdBasis;
    const waived = confirmations[def.waivedConfirmKey];
    const isExcluded = Array.isArray(waived) && waived.length === 0;
    if (isExcluded) return false;
    const isChecked = Array.isArray(waived) && waived.includes(def.feeKey);
    return !basis || !isChecked;
  }).length;

  const toggleSingleOfferFee = (confirmKey, feeKey) => {
    const current = Array.isArray(confirmations[confirmKey]) ? confirmations[confirmKey] : [];
    const next = current.includes(feeKey) ? [] : [feeKey];
    onConfirmationChange(confirmKey, next);
  };

  const hasMoreContent =
    formFields.originalItemsTotal !== '' ||
    formFields.advertisedSavings !== '' ||
    manualOffers.some((o) => formFields[o.thresholdField] !== '');

  const sourceLabel = sourceMode ? SOURCE_LABELS[sourceMode] : null;

  return (
    <section className="surface-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-navy-900">
              Review Cart Details
            </h2>
            {sourceLabel && (
              <span
                className={`text-[11px] font-medium ${
                  sourceMode === 'demo'
                    ? 'text-brand-700'
                    : sourceMode === 'screenshot'
                      ? 'text-brand-700'
                      : 'text-ink-muted'
                }`}
              >
                · {sourceLabel}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-ink-muted">Unlisted fees are assumed to be ₹0.</p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="btn-ghost -mr-1.5 -mt-0.5 shrink-0 hover:bg-danger-50 hover:text-danger-600"
        >
          <RotateCcw className="h-3 w-3" strokeWidth={2} />
          Reset
        </button>
      </div>

      {fieldWarnings?.length > 0 && (
        <div className="mt-4 space-y-2">
          {fieldWarnings.map((warning, idx) => (
            <StatusBanner key={idx} variant="warning" message={warning} />
          ))}
        </div>
      )}

      {/* Group 1: Required cart totals */}
      <div className="mt-5">
        <p className="eyebrow mb-2.5">Cart totals</p>
        <div className="grid grid-cols-1 gap-x-3.5 gap-y-1 sm:grid-cols-2">
          <MoneyInput
            fieldKey="discountedItemsTotal"
            label={FIELD_META.discountedItemsTotal.label}
            value={formFields.discountedItemsTotal}
            onChange={onFieldChange}
            onFocus={onFieldFocus}
            onBlur={onFieldBlur}
            error={fieldErrors.discountedItemsTotal}
            placeholder="189"
            highlightMissing={missingSet.has('discountedItemsTotal')}
          />
          <MoneyInput
            fieldKey="grandTotal"
            label="Grand total"
            value={formFields.grandTotal}
            onChange={onFieldChange}
            onFocus={onFieldFocus}
            onBlur={onFieldBlur}
            error={fieldErrors.grandTotal}
            placeholder="233"
            highlightMissing={missingSet.has('grandTotal')}
          />
        </div>
      </div>

      {/* Group 2: Fees (stable layout, never reparented while typing) */}
      {(primaryFees.length > 0 || secondaryFees.length > 0) && (
        <div className="mt-3 border-t border-line-subtle pt-4">
          <p className="eyebrow mb-2.5">Fees &amp; charges</p>

          {primaryFees.length > 0 && (
            <div className="grid grid-cols-1 gap-x-3.5 gap-y-1 sm:grid-cols-2">
              {primaryFees.map((fee) => (
                <MoneyInput
                  key={fee.field}
                  fieldKey={fee.field}
                  label={fee.label}
                  value={formFields[fee.field]}
                  onChange={onFieldChange}
                  onFocus={onFieldFocus}
                  onBlur={onFieldBlur}
                  error={fieldErrors[fee.field]}
                  placeholder="0"
                  badge={formFields[fee.field] === '' ? 'Assumed ₹0' : null}
                />
              ))}
            </div>
          )}

          {secondaryFees.length > 0 && (
            <div className={primaryFees.length > 0 ? 'mt-1' : ''}>
              <button
                type="button"
                onClick={() => setShowOtherFees((prev) => !prev)}
                className="inline-flex items-center gap-1 py-1 text-xs font-medium text-brand-700 transition-colors hover:text-brand-800"
              >
                {showOtherFees ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
                <span>
                  {showOtherFees
                    ? 'Hide other fees'
                    : `Edit other fees (${secondaryFees.map((f) => f.label.replace(' charge', '')).join(', ')})`}
                </span>
              </button>

              {showOtherFees && (
                <div className="mt-2.5 grid grid-cols-1 gap-x-3.5 gap-y-1 sm:grid-cols-2">
                  {secondaryFees.map((fee) => (
                    <MoneyInput
                      key={fee.field}
                      fieldKey={fee.field}
                      label={fee.label}
                      value={formFields[fee.field]}
                      onChange={onFieldChange}
                      onFocus={onFieldFocus}
                      onBlur={onFieldBlur}
                      error={fieldErrors[fee.field]}
                      placeholder="0"
                      badge={formFields[fee.field] === '' ? 'Assumed ₹0' : null}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Group 3: Automatically detected offers */}
      {detectedOffers.length > 0 && (
        <div className="mt-4 space-y-3 border-t border-line-subtle pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="eyebrow">Detected Offers</h3>
            <span className="text-[11px] text-ink-muted">
              {pendingOfferCount > 0 ? 'Confirm before calculating' : 'Ready'}
            </span>
          </div>
          {detectedOffers.map((def) => (
            <OfferRuleCard
              key={def.id}
              def={def}
              originLabel={sourceMode === 'screenshot' ? 'Detected' : null}
              thresholdValue={formFields[def.thresholdField]}
              thresholdError={fieldErrors[def.thresholdField]}
              onFieldChange={onFieldChange}
              onFieldFocus={onFieldFocus}
              onFieldBlur={onFieldBlur}
              feeEffectiveValue={parseNonNegativeOrZero(formFields[def.feeField])}
              basisValue={confirmations[def.basisConfirmKey] ?? confirmations.thresholdBasis}
              onBasisChange={(val) => onConfirmationChange(def.basisConfirmKey, val)}
              waivedFees={confirmations[def.waivedConfirmKey]}
              onToggleFee={(feeKey) => toggleSingleOfferFee(def.waivedConfirmKey, feeKey)}
              formFields={formFields}
              alwaysShowControls
            />
          ))}
        </div>
      )}

      {/* Group 4: Optional & manually added details (collapsible) */}
      <div className="mt-4 border-t border-line-subtle pt-3.5">
        <button
          type="button"
          onClick={() => setShowMoreDetails((prev) => !prev)}
          className="flex w-full items-center justify-between py-1 text-left text-xs font-medium text-ink-secondary transition-colors hover:text-navy-900"
        >
          <span>
            More details (optional)
            {hasMoreContent && <span className="ml-1.5 text-[11px] text-brand-700">· added</span>}
          </span>
          {showMoreDetails ? (
            <ChevronUp className="h-4 w-4 text-ink-muted" />
          ) : (
            <ChevronDown className="h-4 w-4 text-ink-muted" />
          )}
        </button>

        {showMoreDetails && (
          <div className="mt-3.5 space-y-4">
            <div>
              <p className="eyebrow mb-2.5">Optional totals</p>
              <div className="grid grid-cols-1 gap-x-3.5 gap-y-1 sm:grid-cols-2">
                <MoneyInput
                  fieldKey="originalItemsTotal"
                  label="Original total (MRP)"
                  value={formFields.originalItemsTotal}
                  onChange={onFieldChange}
                  onFocus={onFieldFocus}
                  onBlur={onFieldBlur}
                  error={fieldErrors.originalItemsTotal}
                  placeholder="Optional"
                  highlightMissing={missingSet.has('originalItemsTotal')}
                />
                <MoneyInput
                  fieldKey="advertisedSavings"
                  label="Advertised savings"
                  value={formFields.advertisedSavings}
                  onChange={onFieldChange}
                  onFocus={onFieldFocus}
                  onBlur={onFieldBlur}
                  error={fieldErrors.advertisedSavings}
                  placeholder="Optional"
                />
              </div>
            </div>

            {manualOffers.length > 0 && (
              <div className="space-y-3 border-t border-line-subtle pt-4">
                <p className="eyebrow">Add Offer Thresholds Manually</p>
                {manualOffers.map((def) => (
                  <OfferRuleCard
                    key={def.id}
                    def={def}
                    originLabel="Manual"
                    thresholdValue={formFields[def.thresholdField]}
                    thresholdError={fieldErrors[def.thresholdField]}
                    onFieldChange={onFieldChange}
                    onFieldFocus={onFieldFocus}
                    onFieldBlur={onFieldBlur}
                    feeEffectiveValue={parseNonNegativeOrZero(formFields[def.feeField])}
                    basisValue={confirmations[def.basisConfirmKey] ?? confirmations.thresholdBasis}
                    onBasisChange={(val) => onConfirmationChange(def.basisConfirmKey, val)}
                    waivedFees={confirmations[def.waivedConfirmKey]}
                    onToggleFee={(feeKey) => toggleSingleOfferFee(def.waivedConfirmKey, feeKey)}
                    formFields={formFields}
                    alwaysShowControls={false}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Steady bottom notice area — sits below all inputs so nothing above jumps */}
      {hasMismatch && (
        <div className="mt-4 flex items-start gap-2 rounded-control border border-caution-200 bg-caution-50 px-3 py-2.5 text-[11px] leading-4 text-caution-800">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-caution-600" />
          <span>
            Items + fees ({formatInr(liveCalculatedTotal)}) differs from grand total (
            {formatInr(grandTotalNum)}) by {formatInr(Math.abs(liveDiff))}. Verify amounts if
            needed.
          </span>
        </div>
      )}

      {pendingOfferCount > 0 && (
        <p className="mt-3 text-[11px] font-medium text-caution-700">
          Next step: confirm{' '}
          {pendingOfferCount === 1 ? 'the offer rule' : `${pendingOfferCount} offer rules`} above,
          then calculate.
        </p>
      )}

      <button
        type="button"
        disabled={isCalculating}
        onClick={onCalculate}
        className="btn-primary-lg mt-4 w-full"
      >
        <span>{isCalculating ? 'Calculating…' : 'Calculate Recommendation'}</span>
      </button>
    </section>
  );
}
