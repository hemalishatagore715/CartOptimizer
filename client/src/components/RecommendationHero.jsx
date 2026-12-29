import { AlertCircle } from 'lucide-react';
import { formatInr } from '../utils/format.js';
import { SOURCE_LABELS } from '../utils/validation.js';

function SummaryFigure({ label, value, valueClass = 'text-navy-900', className = '' }) {
  return (
    <div className={`min-w-0 px-4 py-3.5 ${className}`}>
      <p className="text-[11px] font-medium text-ink-muted">{label}</p>
      <p className={`mt-1 text-[17px] font-semibold tracking-[-0.02em] tabular-nums ${valueClass}`}>
        {value}
      </p>
    </div>
  );
}

export function RecommendationHero({
  optimization,
  sourceMode,
  selectedScenarioId,
  onSelectScenario,
}) {
  const { recommendation, explanation, scenarioA, candidateScenarios, warnings } = optimization;
  const activeScenarioB =
    candidateScenarios.find((s) => s.id === selectedScenarioId) || optimization.scenarioB;

  const isAddItems = recommendation.action === 'add_items';
  const netDiff = activeScenarioB ? activeScenarioB.netDifference : 0;
  // Strictly prefer the source mode captured when this recommendation was generated.
  const resolvedSourceMode = optimization.resultSourceMode ?? sourceMode ?? null;
  const sourceLabel = resolvedSourceMode ? SOURCE_LABELS[resolvedSourceMode] : null;

  return (
    <section
      className={`surface-elevated overflow-hidden animate-fade-up border-t-2 ${
        isAddItems ? 'border-t-brand-700' : 'border-t-navy-900'
      }`}
    >
      <div className="p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow">Recommendation</span>
              {sourceLabel && (
                <>
                  <span className="text-line-strong" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      resolvedSourceMode === 'manual' ? 'text-ink-secondary' : 'text-brand-700'
                    }`}
                  >
                    {sourceLabel}
                  </span>
                </>
              )}
            </div>
            <h2
              className={`mt-1.5 text-[28px] font-semibold leading-tight tracking-[-0.03em] sm:text-[32px] ${
                isAddItems ? 'text-brand-700' : 'text-navy-900'
              }`}
            >
              {recommendation.label}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-ink-secondary">
              {explanation.summary}
            </p>
          </div>

          <div className="shrink-0 border-t border-line-subtle pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0 sm:text-right">
            <p className="eyebrow">
              {isAddItems ? 'Recommended total' : 'Payable now'}
            </p>
            <p className="mt-1 text-[34px] font-bold leading-none tracking-[-0.035em] text-navy-900 tabular-nums sm:text-[38px]">
              {formatInr(recommendation.recommendedTotal)}
            </p>
            {activeScenarioB && (
              <p
                className={`mt-2 text-xs font-medium tabular-nums ${
                  netDiff < 0
                    ? 'text-brand-700'
                    : netDiff > 0
                      ? 'text-danger-600'
                      : 'text-ink-muted'
                }`}
              >
                {netDiff < 0
                  ? `Saves ${formatInr(Math.abs(netDiff))} vs waiting`
                  : netDiff > 0
                    ? `Avoids ${formatInr(netDiff)} extra spend`
                    : 'Same total as unlocking offer'}
              </p>
            )}
          </div>
        </div>

        {/* Multi-threshold switcher only when more than one actionable offer exists */}
        {candidateScenarios.length > 1 && (
          <div className="mt-5 flex flex-wrap items-center gap-1.5">
            {candidateScenarios.map((tier) => {
              const selected = activeScenarioB?.id === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => onSelectScenario(tier.id)}
                  className={`h-8 rounded-control border px-3 text-xs font-medium transition-colors tabular-nums ${
                    selected
                      ? 'border-navy-900 bg-navy-900 text-white'
                      : 'border-line bg-surface-muted text-ink-secondary hover:border-line-strong hover:text-navy-900'
                  }`}
                >
                  +{formatInr(tier.additionalItemsRequired)} ({tier.unlockedOfferLabels.join(' + ')})
                </button>
              );
            })}
          </div>
        )}

        {/* Warnings appear only when genuinely relevant */}
        {warnings?.length > 0 && (
          <div className="mt-5 space-y-2">
            {warnings.map((w, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded-control border border-caution-200 bg-caution-50 px-3.5 py-2.5 text-xs leading-5 text-caution-800"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-caution-600" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Single hairline-divided summary ledger strip */}
      {activeScenarioB ? (
        <div className="grid grid-cols-2 divide-y divide-line border-t border-line bg-surface-muted sm:grid-cols-3 sm:divide-x xl:grid-cols-5 xl:divide-y-0">
          <SummaryFigure label="Current total" value={formatInr(scenarioA.currentPayable)} />
          <SummaryFigure label="Alternative total" value={formatInr(activeScenarioB.newPayable)} />
          <SummaryFigure
            label="Additional items"
            value={formatInr(activeScenarioB.additionalItemsRequired)}
          />
          <SummaryFigure
            label="Fees waived"
            value={formatInr(activeScenarioB.feesWaived)}
            valueClass="text-brand-700"
          />
          <SummaryFigure
            label={netDiff < 0 ? 'Net savings' : netDiff > 0 ? 'Net extra spend' : 'Net difference'}
            value={formatInr(Math.abs(netDiff), { signed: false })}
            valueClass={
              netDiff < 0
                ? 'text-brand-700'
                : netDiff > 0
                  ? 'text-danger-600'
                  : 'text-navy-900'
            }
            className="col-span-2 sm:col-span-1"
          />
        </div>
      ) : (
        <div className="border-t border-line bg-surface-muted px-6 py-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-muted">Current total</span>
            <span className="font-semibold text-navy-900 tabular-nums">
              {formatInr(scenarioA.currentPayable)}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
