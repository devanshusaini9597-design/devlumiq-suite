'use client';

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, LogOut, Trash2, Loader2 } from 'lucide-react';

export type ConfirmVariant = 'danger' | 'primary' | 'neutral' | 'warning';

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
  /** @deprecated use variant */
  tone?: 'danger' | 'warning' | 'neutral';
  loading?: boolean;
  busy?: boolean;
  /** Overlay z-index class for nested dialogs (e.g. z-[120]). */
  zClassName?: string;
}

const variantStyles: Record<ConfirmVariant, { icon: typeof AlertTriangle; btnClass: string; iconBg: string }> = {
  danger: {
    icon: Trash2,
    btnClass: 'bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/25',
    iconBg: 'bg-red-100 text-red-600',
  },
  warning: {
    icon: AlertTriangle,
    btnClass: 'bg-amber-600 hover:bg-amber-700 text-white shadow-lg shadow-amber-500/25',
    iconBg: 'bg-amber-100 text-amber-700',
  },
  primary: {
    icon: LogOut,
    btnClass: 'bg-brand-600 hover:bg-brand-700 text-white shadow-lg shadow-brand-500/25',
    iconBg: 'bg-brand-100 text-brand-600',
  },
  neutral: {
    icon: AlertTriangle,
    btnClass: 'bg-stone-700 hover:bg-stone-800 text-white',
    iconBg: 'bg-stone-100 text-stone-600',
  },
};

function mapTone(tone?: ConfirmModalProps['tone']): ConfirmVariant | undefined {
  if (!tone) return undefined;
  if (tone === 'warning') return 'warning';
  if (tone === 'neutral') return 'neutral';
  return 'danger';
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  variant,
  tone,
  loading = false,
  busy = false,
  zClassName = 'z-[90]',
}: ConfirmModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const resolved = variant ?? mapTone(tone) ?? 'danger';
  const style = variantStyles[resolved];
  const Icon = style.icon;
  const isBusy = loading || busy;

  useEffect(() => {
    if (!open) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) onClose();
    };
    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [open, onClose, isBusy]);

  return (
    <AnimatePresence>
      {open && (
        <div className={`fixed inset-0 ${zClassName} flex items-center justify-center p-4`}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm"
            aria-hidden
            onClick={isBusy ? undefined : onClose}
          />
          <motion.div
            ref={panelRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            aria-describedby="confirm-modal-desc"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-stone-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="p-6 sm:p-8">
              <div className="flex items-start gap-4">
                <div className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${style.iconBg}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h2 id="confirm-modal-title" className="text-lg font-bold text-stone-900">
                    {title}
                  </h2>
                  <p id="confirm-modal-desc" className="text-stone-600 text-sm mt-1.5 leading-relaxed">
                    {description}
                  </p>
                </div>
              </div>
              <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isBusy}
                  className="flex-1 px-4 py-3 rounded-xl font-semibold border-2 border-stone-200 text-stone-700 hover:bg-stone-50 transition-colors disabled:opacity-60"
                >
                  {cancelLabel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onConfirm();
                  }}
                  disabled={isBusy}
                  className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold transition-all disabled:opacity-70 ${style.btnClass}`}
                >
                  {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isBusy ? 'Please wait…' : confirmLabel}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default ConfirmModal;
