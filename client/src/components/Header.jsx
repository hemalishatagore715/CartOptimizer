import { ShoppingBag } from 'lucide-react';

export function Header({ health, healthError, onLoadDemo, isDemoActive }) {
  const sarvamConfigured = Boolean(health?.sarvam?.configured);

  let statusDot = null;
  let statusText = '';
  if (healthError) {
    statusDot = 'bg-danger-600';
    statusText = 'Offline';
  } else if (health) {
    if (sarvamConfigured) {
      statusDot = 'bg-brand-600';
      statusText = 'Ready';
    } else {
      statusDot = 'bg-caution-600';
      statusText = 'Demo only';
    }
  }

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-navy-900 text-white shadow-control">
            <ShoppingBag className="h-4 w-4 text-brand-200" strokeWidth={2} />
          </div>
          <div className="flex min-w-0 flex-col sm:flex-row sm:items-center sm:gap-3">
            <h1 className="truncate text-[15px] font-semibold tracking-[-0.02em] text-navy-900">
              Cart Optimizer
            </h1>
            <span className="hidden h-3.5 w-px bg-line-strong sm:block" aria-hidden="true" />
            <p className="truncate text-xs text-ink-muted">Spend smarter at checkout.</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {statusDot && (
            <span className="hidden items-center gap-1.5 text-xs font-medium text-ink-secondary sm:inline-flex">
              <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} aria-hidden="true" />
              {statusText}
            </span>
          )}
          <button
            type="button"
            onClick={onLoadDemo}
            className={`btn-secondary h-8 px-3 text-xs ${
              isDemoActive
                ? 'border-brand-700 bg-brand-50 text-brand-800 hover:border-brand-700 hover:bg-brand-50'
                : ''
            }`}
          >
            {isDemoActive ? 'Demo Active' : 'Demo Cart'}
          </button>
        </div>
      </div>
    </header>
  );
}
