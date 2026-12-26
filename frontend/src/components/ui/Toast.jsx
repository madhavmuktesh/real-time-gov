import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const STYLES = {
  success: { icon: CheckCircle2, cls: 'text-emerald-600', bar: 'bg-emerald-500' },
  error: { icon: AlertCircle, cls: 'text-rose-600', bar: 'bg-rose-500' },
  info: { icon: Info, cls: 'text-brand-600', bar: 'bg-brand-500' },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback(
    (type, message, duration = 4500) => {
      const id = ++idRef.current;
      setToasts((list) => {
        // Several failing requests can report the same thing at once — show it once
        if (list.some((t) => t.type === type && t.message === message)) return list;
        return [...list.slice(-3), { id, type, message }];
      });
      setTimeout(() => dismiss(id), duration);
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      success: (m, d) => push('success', m, d),
      error: (m, d) => push('error', m, d ?? 6000),
      info: (m, d) => push('info', m, d),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[200] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end" aria-live="polite">
        {toasts.map((t) => {
          const { icon: Icon, cls, bar } = STYLES[t.type];
          return (
            <div key={t.id} className="glass pointer-events-auto relative flex w-full max-w-sm animate-slide-in-right items-start gap-3 overflow-hidden rounded-xl py-3.5 pl-4 pr-3">
              <span className={`absolute inset-y-0 left-0 w-1 ${bar}`} />
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cls}`} aria-hidden />
              <p className="flex-1 text-sm font-medium text-slate-800">{t.message}</p>
              <button onClick={() => dismiss(t.id)} className="rounded-md p-1 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800" aria-label="Dismiss notification">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
};
