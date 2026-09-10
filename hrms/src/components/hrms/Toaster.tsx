'use client';

import { useEffect } from 'react';
import { useToast } from '@/components/ui/Toast';
import type { ToastEvent } from '@/lib/hrms-api';

/**
 * Bridges the fire-and-forget `hrms:toast` event bus (see lib/hrms-api) into the
 * suite ToastProvider mounted in the root layout, so HRMS and ATS render toasts
 * with one visual language and one stacking context.
 *
 * Call sites keep using toast() / toastSuccess() / toastError() unchanged.
 */
export default function Toaster() {
  const { toast } = useToast();

  useEffect(() => {
    function onToast(e: Event) {
      const detail = (e as CustomEvent<ToastEvent>).detail;
      if (!detail) return;
      toast({
        type: detail.tone,
        title: detail.title,
        message: detail.description,
        duration: detail.durationMs ?? 4000,
      });
    }
    window.addEventListener('hrms:toast', onToast as EventListener);
    return () => window.removeEventListener('hrms:toast', onToast as EventListener);
  }, [toast]);

  return null;
}
