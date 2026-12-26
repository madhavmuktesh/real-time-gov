import { AlertCircle, CheckCircle2, Info, TriangleAlert, X, Loader2 } from 'lucide-react';
import { initials, statusMeta } from '../../lib/format';

/* ---------- Card ---------- */
export const Card = ({ as: Tag = 'div', className = '', hover = false, children, ...props }) => (
  <Tag className={`glass rounded-2xl ${hover ? 'glass-hover' : ''} ${className}`} {...props}>
    {children}
  </Tag>
);

/* ---------- Alert ---------- */
const ALERT = {
  error: { icon: AlertCircle, cls: 'border-rose-200 bg-rose-50 text-rose-800' },
  success: { icon: CheckCircle2, cls: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  warning: { icon: TriangleAlert, cls: 'border-amber-200 bg-amber-50 text-amber-800' },
  info: { icon: Info, cls: 'border-brand-200 bg-brand-50 text-brand-800' },
};

export const Alert = ({ type = 'info', title, children, onClose, className = '' }) => {
  if (!children && !title) return null;
  const { icon: Icon, cls } = ALERT[type];
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`flex animate-fade-in items-start gap-3 rounded-xl border px-4 py-3 text-sm ${cls} ${className}`}>
      <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5 opacity-90' : ''}>{children}</div>}
      </div>
      {onClose && (
        <button onClick={onClose} className="-m-1 rounded-md p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100" aria-label="Dismiss">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

/* ---------- Loading ---------- */
export const Spinner = ({ className = 'h-5 w-5' }) => <Loader2 className={`animate-spin text-brand-600 ${className}`} aria-label="Loading" />;

export const Skeleton = ({ className = '' }) => (
  <div className={`relative overflow-hidden rounded-lg bg-slate-200/70 ${className}`}>
    <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/70 to-transparent" />
  </div>
);

export const PageLoader = ({ label = 'Loading…' }) => (
  <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4" role="status">
    <div className="relative h-12 w-12">
      <div className="absolute inset-0 rounded-full border-[3px] border-slate-200" />
      <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-r-accent-500 border-t-brand-600" />
    </div>
    <p className="text-sm font-medium text-slate-500">{label}</p>
  </div>
);

/* ---------- Status ---------- */
export const LiveDot = ({ status, size = 'h-2.5 w-2.5' }) => {
  const meta = statusMeta(status);
  return (
    <span className={`relative inline-flex shrink-0 ${size}`}>
      {meta.live && <span className={`absolute inline-flex h-full w-full animate-ping2 rounded-full opacity-60 ${meta.dot}`} />}
      <span className={`relative inline-flex rounded-full ${size} ${meta.dot}`} />
    </span>
  );
};

export const StatusBadge = ({ status, className = '' }) => {
  const meta = statusMeta(status);
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-bold uppercase tracking-[0.08em] ${meta.chip} ${className}`}>
      <LiveDot status={status} size="h-2 w-2" />
      {meta.label}
    </span>
  );
};

export const Badge = ({ tone = 'slate', className = '', children }) => {
  const tones = {
    slate: 'border-slate-200 bg-slate-100 text-slate-700',
    brand: 'border-brand-200 bg-brand-50 text-brand-700',
    teal: 'border-accent-200 bg-accent-50 text-accent-700',
    amber: 'border-amber-200 bg-amber-50 text-amber-800',
    rose: 'border-rose-200 bg-rose-50 text-rose-700',
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  };
  return <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${tones[tone]} ${className}`}>{children}</span>;
};

/* ---------- Avatar ---------- */
// Monogram tiles in classic solid inks (no gradients)
const AVATAR_TONES = [
  'bg-forest-700 text-paper-50',
  'bg-crop-600 text-paper-50',
  'bg-brass-500 text-forest-950',
  'bg-forest-200 text-forest-900',
  'bg-steel-600 text-paper-50',
  'bg-paper-300 text-forest-900',
];

export const Avatar = ({ name = '', size = 'h-11 w-11 text-sm', status, className = '' }) => {
  const hash = [...name].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return (
    <div className={`relative shrink-0 ${className}`}>
      <div className={`flex items-center justify-center rounded-lg font-serif font-semibold ring-1 ring-inset ring-black/5 ${AVATAR_TONES[hash % AVATAR_TONES.length]} ${size}`}>
        {initials(name)}
      </div>
      {status && (
        <span className="absolute -bottom-1 -right-1 flex rounded-full border-[3px] border-paper-50 bg-paper-50">
          <LiveDot status={status} size="h-2.5 w-2.5" />
        </span>
      )}
    </div>
  );
};

/* ---------- Empty state ---------- */
export const EmptyState = ({ icon: Icon = Info, title, description, action, className = '' }) => (
  <div className={`flex flex-col items-center justify-center px-6 py-14 text-center ${className}`}>
    <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-forest-300 bg-forest-50">
      <Icon className="h-7 w-7 text-brand-600" aria-hidden />
    </div>
    <h3 className="font-serif text-xl font-semibold text-ink-900">{title}</h3>
    {description && <p className="mt-1.5 max-w-sm text-sm text-slate-500">{description}</p>}
    {action && <div className="mt-6">{action}</div>}
  </div>
);

/* ---------- Stat card ---------- */
export const StatCard = ({ icon: Icon, label, value, hint, tone = 'brand', className = '' }) => {
  const tones = {
    brand: 'bg-brand-50 text-brand-600 ring-brand-100',
    teal: 'bg-accent-50 text-accent-600 ring-accent-100',
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
    sky: 'bg-sky-50 text-sky-600 ring-sky-100',
    rose: 'bg-rose-50 text-rose-600 ring-rose-100',
  };
  return (
    <Card className={`p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-500">{label}</p>
          <p className="mt-2 font-serif text-4xl font-semibold tracking-tight text-ink-900 tabular-nums">{value ?? '—'}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}>
            <Icon className="h-5 w-5" aria-hidden />
          </div>
        )}
      </div>
    </Card>
  );
};
