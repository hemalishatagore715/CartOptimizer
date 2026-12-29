import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { formatInr } from '../utils/format.js';

export function CalculationBreakdown({ optimization }) {
  const [open, setOpen] = useState(false);
  const { breakdown } = optimization;

  if (!breakdown?.length) return null;

  return (
    <section className="surface-card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between px-5 py-3.5 text-left text-[13px] font-medium text-navy-900 transition-colors hover:bg-surface-muted sm:px-6"
      >
        <span>View calculation</span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-ink-muted" />
        ) : (
          <ChevronDown className="h-4 w-4 text-ink-muted" />
        )}
      </button>

      {open && (
        <div className="border-t border-line bg-surface-muted/60 px-5 py-2 sm:px-6">
          <dl className="divide-y divide-line-subtle text-[13px]">
            {breakdown.map((row) => {
              const isBold =
                row.kind === 'total' ||
                row.kind === 'savings' ||
                row.kind === 'cost' ||
                row.kind === 'neutral';
              const valueClass =
                row.kind === 'waiver' || row.kind === 'savings'
                  ? 'text-brand-700'
                  : row.kind === 'cost'
                    ? 'text-danger-600'
                    : 'text-navy-900';

              return (
                <div key={row.id} className="flex items-center justify-between gap-4 py-2.5">
                  <dt className={isBold ? 'font-semibold text-navy-900' : 'text-ink-secondary'}>
                    {row.label}
                  </dt>
                  <dd
                    className={`tabular-nums whitespace-nowrap ${
                      isBold ? 'font-semibold' : 'font-medium'
                    } ${valueClass}`}
                  >
                    {row.kind === 'waiver' ||
                    row.kind === 'savings' ||
                    row.kind === 'cost' ||
                    row.kind === 'neutral'
                      ? formatInr(row.value, { signed: true })
                      : formatInr(row.value)}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      )}
    </section>
  );
}
