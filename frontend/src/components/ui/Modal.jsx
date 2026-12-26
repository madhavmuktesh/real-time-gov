import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, TriangleAlert } from 'lucide-react';
import Button from './Button';

/** Accessible modal: Esc to close, focus moved inside, background scroll locked. */
export const Modal = ({ open, onClose, title, description, children, footer, size = 'max-w-lg' }) => {
  const panelRef = useRef(null);
  // Parents usually pass an inline onClose; keep the latest one in a ref so the
  // effect below runs only on open/close (re-running it on every keystroke
  // would steal focus from the field being typed in).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    // Focus the first field if there is one, otherwise the dialog itself
    const firstField = panelRef.current?.querySelector('input:not([type=hidden]):not([disabled]), select, textarea');
    (firstField || panelRef.current)?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/40 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`glass relative flex max-h-[92vh] w-full ${size} animate-scale-in flex-col rounded-t-3xl shadow-2xl outline-none focus-visible:ring-0 sm:rounded-3xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div className="min-w-0">
            <h2 id="modal-title" className="font-serif text-xl font-semibold text-ink-900">
              {title}
            </h2>
            {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
          </div>
          <button onClick={onClose} className="-mr-2 rounded-lg p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900" aria-label="Close dialog">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-6 py-4 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};

export const ConfirmDialog = ({ open, onClose, onConfirm, title, description, children, confirmLabel = 'Confirm', loading = false, danger = true }) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    size="max-w-md"
    footer={
      <>
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant={danger ? 'solidDanger' : 'primary'} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </>
    }
  >
    <div className="flex gap-4">
      {danger && (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50">
          <TriangleAlert className="h-5 w-5 text-rose-700" />
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-3">
        <p className="text-sm leading-relaxed text-slate-600">{description}</p>
        {children}
      </div>
    </div>
  </Modal>
);
