'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import type { ToastEvent, ToastTone } from '@/lib/hrms-api';

interface ToastItem extends ToastEvent {
  id: string;
}

const TONE_STYLES: Record<ToastTone, { bg: string; ring: string; icon: typeof CheckCircle2 }> = {
  success: { bg: 'bg-emerald-50 text-emerald-900', ring: 'ring-emerald-200', icon: CheckCircle2 },
  error:   { bg: 'bg-rose-50 text-rose-900',       ring: 'ring-rose-200',    icon: AlertCircle },
  info:    { bg: 'bg-sky-50 text-sky-900',         ring: 'ring-sky-200',     icon: Info },
  warning: { bg: 'bg-amber-50 text-amber-900',     ring: 'ring-amber-200',   icon: AlertTriangle },
};

export default function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    function onToast(e: Event) {
      const detail = (e as CustomEvent<ToastEvent>).detail;
      if (!detail) return;
      const id = Math.random().toString(36).slice(2);
      const item: ToastItem = { id, ...detail };
      setToasts((xs) => [...xs, item]);
      const ms = detail.durationMs ?? 4000;
      setTimeout(() => setToasts((xs) => xs.filter((t) => t.id !== id)), ms);
    }
    window.addEventListener('hrms:toast', onToast as EventListener);
    return () => window.removeEventListener('hrms:toast', onToast as EventListener);
  }, []);

  return (
    <div className="fixed top-4 right-4 z-[80] flex flex-col gap-2 w-[min(92vw,360px)] pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => {
          const cfg = TONE_STYLES[t.tone];
          const Icon = cfg.icon;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 20, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto rounded-xl shadow-lg ring-1 ${cfg.ring} ${cfg.bg} px-3.5 py-3 flex items-start gap-3`}
            >
              <Icon className="w-5 h-5 mt-0.5 flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug">{t.title}</p>
                {t.description && (
                  <p className="text-xs opacity-80 mt-0.5 break-words">{t.description}</p>
                )}
              </div>
              <button
                onClick={() => setToasts((xs) => xs.filter((x) => x.id !== t.id))}
                className="text-current/60 hover:text-current/100 flex-shrink-0"
                aria-label="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
