import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../utils/format';

const SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-6xl',
};

/** Accessible modal: portal, backdrop blur, ESC to close, body scroll lock. */
export function Modal({ open, onClose, title, subtitle, size = 'md', children, footer, hideClose = false, className = '' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-4">
      <div className="overlay-backdrop fixed inset-0 animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title || 'Dialog'}
        className={cn(
          'relative z-10 w-full animate-scale-in rounded-t-3xl bg-card shadow-card ring-1 ring-line sm:rounded-3xl',
          SIZES[size],
          className
        )}
      >
        {(title || !hideClose) && (
          <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
            <div>
              {title && <h3 className="font-display text-xl font-bold text-fg">{title}</h3>}
              {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
            </div>
            {!hideClose && (
              <button
                onClick={onClose}
                aria-label="Close dialog"
                className="rounded-full p-2 text-muted transition hover:bg-fg/10 hover:text-fg"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}
        <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

/** Side drawer (used for cart, filters, mobile nav). */
export function Drawer({ open, onClose, title, side = 'right', width = 'max-w-md', children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  const pos = side === 'right' ? 'right-0' : 'left-0';
  const anim = side === 'right' ? 'translate-x-0' : 'translate-x-0';

  return createPortal(
    <div className="fixed inset-0 z-[95]">
      <div className="overlay-backdrop absolute inset-0 animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title || 'Panel'}
        className={cn(
          'absolute top-0 h-full w-full animate-fade-in bg-card shadow-card',
          pos,
          width,
          side === 'right' ? 'border-l border-line' : 'border-r border-line',
          anim
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <h3 className="font-display text-lg font-bold text-fg">{title}</h3>
          <button onClick={onClose} aria-label="Close panel" className="rounded-full p-2 text-muted hover:bg-fg/10 hover:text-fg">
            <X size={18} />
          </button>
        </div>
        <div className="h-[calc(100%-8rem)] overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="absolute inset-x-0 bottom-0 border-t border-line bg-card px-5 py-4">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

/** Confirmation dialog. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger', // danger | primary
  loading = false,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button onClick={onClose} className="btn-outline btn-sm" disabled={loading}>
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={cn('btn btn-sm', tone === 'danger' ? 'bg-chili text-white hover:bg-chili/90' : 'btn-gold')}
          >
            {loading ? 'Working…' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-muted">{message}</p>
    </Modal>
  );
}
