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
  error: { icon: AlertCircle, cls: 'border-rose-400/30 bg-rose-500/10 text-rose-200' },
  success: { icon: CheckCircle2, cls: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200' },
  warning: { icon: TriangleAlert, cls: 'border-amber-400/30 bg-amber-500/10 text-amber-200' },
  info: { icon: Info, cls: 'border-brand-400/30 bg-brand-500/10 text-indigo-200' },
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
        <button onClick={onClose} className="-m-1 rounded-md p-1 opacity-70 transition hover:bg-white/10 hover:opacity-100" aria-label="Dismiss">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

/* ---------- Loading ---------- */
export const Spinner = ({ className = 'h-5 w-5' }) => <Loader2 className={`animate-spin text-brand-300 ${className}`} aria-label="Loading" />;

export const Skeleton = ({ className = '' }) => (
  <div className={`relative overflow-hidden rounded-lg bg-white/[0.05] ${className}`}>
    <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
  </div>
);

export const PageLoader = ({ label = 'Loading…' }) => (
  <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4" role="status">
    <div className="relative h-12 w-12">
      <div className="absolute inset-0 rounded-full border-2 border-white/10" />
      <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand-400 border-r-accent-400" />
    </div>
    <p className="text-sm font-medium text-slate-400">{label}</p>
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
    <span className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.chip} ${className}`}>
      <LiveDot status={status} size="h-2 w-2" />
      {meta.label}
    </span>
  );
};

export const Badge = ({ tone = 'slate', className = '', children }) => {
  const tones = {
    slate: 'border-white/10 bg-white/[0.04] text-slate-300',
    brand: 'border-brand-400/30 bg-brand-500/10 text-indigo-200',
    teal: 'border-accent-400/30 bg-accent-500/10 text-teal-200',
    amber: 'border-amber-400/30 bg-amber-500/10 text-amber-200',
    rose: 'border-rose-400/30 bg-rose-500/10 text-rose-200',
    emerald: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200',
  };
  return <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${tones[tone]} ${className}`}>{children}</span>;
};

/* ---------- Avatar ---------- */
const AVATAR_GRADIENTS = [
  'from-indigo-500 to-violet-500',
  'from-teal-500 to-emerald-500',
  'from-sky-500 to-indigo-500',
  'from-fuchsia-500 to-pink-500',
  'from-amber-500 to-orange-500',
  'from-cyan-500 to-teal-500',
];

export const Avatar = ({ name = '', size = 'h-11 w-11 text-sm', status, className = '' }) => {
  const hash = [...name].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return (
    <div className={`relative shrink-0 ${className}`}>
      <div className={`flex items-center justify-center rounded-xl bg-gradient-to-br font-bold text-white shadow-lg ${AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length]} ${size}`}>
        {initials(name)}
      </div>
      {status && (
        <span className="absolute -bottom-1 -right-1 flex rounded-full border-[3px] border-ink-900 bg-ink-900">
          <LiveDot status={status} size="h-2.5 w-2.5" />
        </span>
      )}
    </div>
  );
};

/* ---------- Empty state ---------- */
export const EmptyState = ({ icon: Icon = Info, title, description, action, className = '' }) => (
  <div className={`flex flex-col items-center justify-center px-6 py-14 text-center ${className}`}>
    <div className="relative mb-5">
      <div className="absolute inset-0 rounded-2xl bg-brand-500/20 blur-xl" />
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-ink-800">
        <Icon className="h-7 w-7 text-brand-300" aria-hidden />
      </div>
    </div>
    <h3 className="text-lg font-bold text-white">{title}</h3>
    {description && <p className="mt-1.5 max-w-sm text-sm text-slate-400">{description}</p>}
    {action && <div className="mt-6">{action}</div>}
  </div>
);

/* ---------- Stat card ---------- */
export const StatCard = ({ icon: Icon, label, value, hint, tone = 'brand', className = '' }) => {
  const tones = {
    brand: 'from-brand-500/20 text-brand-300',
    teal: 'from-accent-500/20 text-accent-300',
    emerald: 'from-emerald-500/20 text-emerald-300',
    amber: 'from-amber-500/20 text-amber-300',
    sky: 'from-sky-500/20 text-sky-300',
    rose: 'from-rose-500/20 text-rose-300',
  };
  return (
    <Card className={`relative overflow-hidden p-5 ${className}`}>
      <div className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br to-transparent blur-2xl ${tones[tone]}`} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-white tabular-nums">{value ?? '—'}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br to-white/[0.02] ${tones[tone]}`}>
            <Icon className="h-5 w-5" aria-hidden />
          </div>
        )}
      </div>
    </Card>
  );
};
