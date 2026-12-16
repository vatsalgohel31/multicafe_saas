import { useEffect } from 'react';
import { X } from 'lucide-react';

export function OffCanvasDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer = null,
  size = 'md',
  headerTone = 'espresso',
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const widthClass =
    size === 'lg'
      ? 'max-w-2xl'
      : size === 'sm'
        ? 'max-w-md'
        : 'max-w-lg';

  const headerClass =
    headerTone === 'navy'
      ? 'bg-slate-900 text-white border-b border-slate-800'
      : headerTone === 'darkRoast'
        ? 'bg-[#1D110A] text-amber-50 border-b border-amber-900/40'
        : 'bg-[#3B2314] text-amber-50 border-b border-[#5C341E]';

  return (
    <div
      className={`fixed inset-0 z-50 transition-all duration-300 ${
        open ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
      }`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-slate-950/55 backdrop-blur-[2px] transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-6 sm:pl-10">
        <aside
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Side panel'}
          className={`flex h-full w-screen ${widthClass} flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${
            open ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className={`flex items-start justify-between gap-4 px-5 py-4 sm:px-6 ${headerClass}`}>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold leading-snug">{title}</h2>
              {subtitle && <p className="mt-0.5 text-xs opacity-80">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>

          {footer && (
            <div className="border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">{footer}</div>
          )}
        </aside>
      </div>
    </div>
  );
}
