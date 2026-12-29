import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const STYLES = {
  info: {
    container: 'border-line bg-surface-muted text-ink-secondary',
    icon: Info,
    iconColor: 'text-ink-muted',
  },
  demo: {
    container: 'border-brand-200 bg-brand-50 text-brand-800',
    icon: Info,
    iconColor: 'text-brand-700',
  },
  success: {
    container: 'border-brand-200 bg-brand-50 text-brand-800',
    icon: CheckCircle2,
    iconColor: 'text-brand-700',
  },
  warning: {
    container: 'border-caution-200 bg-caution-50 text-caution-800',
    icon: AlertCircle,
    iconColor: 'text-caution-600',
  },
  error: {
    container: 'border-danger-200 bg-danger-50 text-danger-700',
    icon: AlertCircle,
    iconColor: 'text-danger-600',
  },
};

export function StatusBanner({ variant = 'info', title, message, onDismiss, action }) {
  const style = STYLES[variant] || STYLES.info;
  const Icon = style.icon;

  return (
    <div
      className={`flex items-start gap-2.5 rounded-control border px-3.5 py-2.5 text-xs ${style.container}`}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${style.iconColor}`} strokeWidth={2} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold leading-5">{title}</p>}
        {message && (
          <p className={`leading-5 ${title ? 'mt-0.5 opacity-90' : ''}`}>{message}</p>
        )}
        {action && <div className="mt-2">{action}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded p-0.5 opacity-60 transition-opacity hover:opacity-100"
          aria-label="Dismiss message"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
