import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Info, Database, X } from 'lucide-react';

export type ToastVariant = 'success' | 'info' | 'warning' | 'sync';

export interface ToastPayload {
  id?: string;
  title?: string;
  message: string;
  variant?: ToastVariant;
  durationMs?: number;
}

const TOAST_EVENT = 'gedipi:toast';

export function emitAppToast(payload: ToastPayload) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<ToastPayload>(TOAST_EVENT, { detail: payload }));
}

interface ActiveToast extends Required<Pick<ToastPayload, 'id' | 'message' | 'variant'>> {
  title?: string;
}

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ActiveToast[]>([]);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<ToastPayload>;
      const detail = custom.detail;
      if (!detail?.message) return;

      const id = detail.id || `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const variant = detail.variant || 'success';
      const duration = detail.durationMs || 3800;

      setToasts(prev => {
        const filtered = prev.filter(t => t.message !== detail.message).slice(-3);
        return [...filtered, { id, title: detail.title, message: detail.message, variant }];
      });

      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, duration);
    };

    window.addEventListener(TOAST_EVENT, handler);
    return () => window.removeEventListener(TOAST_EVENT, handler);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print"
    >
      {toasts.map(toast => {
        const styles =
          toast.variant === 'warning'
            ? 'border-amber-400 bg-amber-50/95 dark:bg-slate-900/95 text-amber-950 dark:text-amber-200'
            : toast.variant === 'sync'
            ? 'border-emerald-500/80 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100'
            : toast.variant === 'info'
            ? 'border-blue-500/80 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100'
            : 'border-emerald-500/80 bg-emerald-50/95 dark:bg-slate-900/95 text-emerald-950 dark:text-emerald-100';

        const Icon =
          toast.variant === 'warning'
            ? AlertTriangle
            : toast.variant === 'sync'
            ? Database
            : toast.variant === 'info'
            ? Info
            : CheckCircle2;

        const iconColor =
          toast.variant === 'warning'
            ? 'text-amber-600 dark:text-amber-400'
            : toast.variant === 'info'
            ? 'text-blue-600 dark:text-blue-400'
            : 'text-emerald-600 dark:text-emerald-400';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto backdrop-blur-md border-l-4 border rounded-xl p-3.5 shadow-xl flex items-start gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-200 ${styles}`}
          >
            <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              {toast.title && (
                <p className="text-[11px] font-black uppercase tracking-wider opacity-80">
                  {toast.title}
                </p>
              )}
              <p className="text-xs font-semibold leading-snug">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              aria-label="Cerrar notificación"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
