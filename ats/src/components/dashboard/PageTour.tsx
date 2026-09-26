'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, X, ChevronLeft, ChevronRight, Check } from 'lucide-react';

export type PageTourStep = {
  id: string;
  title: string;
  body: string;
  target?: string;
};

type Rect = { top: number; left: number; width: number; height: number };

const PAD = 10;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function PageTour({
  steps,
  storageKey,
  /** Accessible name only — the floating control is icon-only. */
  buttonLabel = 'Page guide',
}: {
  steps: PageTourStep[];
  storageKey: string;
  buttonLabel?: string;
}) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const liveEl = useRef<Element | null>(null);
  const runId = useRef(0);
  const focusing = useRef(false);
  const current = steps[step];

  useEffect(() => {
    setMounted(true);
  }, []);

  const clearLive = useCallback(() => {
    if (liveEl.current) {
      liveEl.current.classList.remove('pipeline-tour-target-live');
      liveEl.current = null;
    }
  }, []);

  const close = useCallback(
    (mark: boolean) => {
      setOpen(false);
      setRect(null);
      clearLive();
      if (mark) {
        try {
          localStorage.setItem(storageKey, '1');
        } catch {
          /* ignore */
        }
      }
    },
    [clearLive, storageKey],
  );

  const openTour = useCallback(() => {
    setStep(0);
    setRect(null);
    setOpen(true);
  }, []);

  const focusTarget = useCallback(async () => {
    const id = ++runId.current;
    clearLive();
    if (!open) {
      setRect(null);
      return;
    }
    const cur = steps[step];
    if (!cur?.target) {
      setRect(null);
      return;
    }
    focusing.current = true;
    await wait(80);
    if (id !== runId.current) return;
    const el = document.querySelector(cur.target);
    if (!el) {
      setRect(null);
      focusing.current = false;
      return;
    }
    el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    await wait(420);
    if (id !== runId.current) return;
    const r = el.getBoundingClientRect();
    setRect({
      top: Math.max(8, r.top - PAD),
      left: Math.max(8, r.left - PAD),
      width: Math.min(window.innerWidth - 16, r.width + PAD * 2),
      height: Math.min(window.innerHeight - 16, r.height + PAD * 2),
    });
    el.classList.add('pipeline-tour-target-live');
    liveEl.current = el;
    focusing.current = false;
  }, [open, step, clearLive, steps]);

  useEffect(() => {
    try {
      if (!localStorage.getItem(storageKey)) {
        setStep(0);
        setOpen(true);
      }
    } catch {
      /* ignore */
    }
  }, [storageKey]);

  useEffect(() => {
    void focusTarget();
    if (!open) return;
    const onResize = () => {
      if (focusing.current) return;
      void focusTarget();
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    return () => {
      clearLive();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
    };
  }, [focusTarget, clearLive, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true);
      if (e.key === 'ArrowRight') setStep((s) => Math.min(s + 1, steps.length - 1));
      if (e.key === 'ArrowLeft') setStep((s) => Math.max(s - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close, steps.length]);

  if (!mounted) return null;
  const hole = rect;

  return createPortal(
    <>
      {!open && (
        <button
          type="button"
          onClick={openTour}
          className="fixed bottom-6 right-6 z-[200] flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-brand-600 text-white shadow-[0_12px_28px_-8px_rgba(13,148,136,0.55)] ring-1 ring-brand-700/20 transition-all hover:bg-brand-700 hover:scale-[1.04] hover:shadow-[0_16px_32px_-8px_rgba(13,148,136,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
          aria-label={buttonLabel}
          title={buttonLabel}
        >
          <HelpCircle className="h-5 w-5" strokeWidth={2} />
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-[220]" role="dialog" aria-modal="true">
          {hole ? (
            <>
              <div className="absolute left-0 right-0 top-0 bg-stone-900/60" style={{ height: Math.max(0, hole.top) }} onClick={() => close(true)} aria-hidden />
              <div className="absolute left-0 right-0 bottom-0 bg-stone-900/60" style={{ top: hole.top + hole.height }} onClick={() => close(true)} aria-hidden />
              <div className="absolute bg-stone-900/60" style={{ top: hole.top, left: 0, width: Math.max(0, hole.left), height: hole.height }} onClick={() => close(true)} aria-hidden />
              <div className="absolute bg-stone-900/60" style={{ top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height }} onClick={() => close(true)} aria-hidden />
              <div className="absolute rounded-2xl ring-2 ring-brand-400/90 shadow-[0_0_0_4px_rgba(13,148,136,0.15)] pointer-events-none" style={{ top: hole.top, left: hole.left, width: hole.width, height: hole.height }} />
            </>
          ) : (
            <button type="button" className="absolute inset-0 bg-stone-900/55" aria-label="Close guide" onClick={() => close(true)} />
          )}
          <aside className="absolute bottom-6 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-6 z-[230] w-[min(100%-1.5rem,22rem)] rounded-2xl border border-stone-200 bg-white shadow-2xl overflow-hidden pointer-events-auto">
            <div className="px-4 py-3.5 border-b border-stone-100 bg-white flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-brand-600">
                  Overview · {step + 1} of {steps.length}
                </p>
                <h2 className="text-base font-bold text-stone-900 mt-0.5 tracking-tight">{current?.title}</h2>
              </div>
              <button type="button" onClick={() => close(true)} className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-600" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="px-4 py-3.5 text-sm text-stone-600 leading-relaxed">{current?.body}</p>
            <div className="flex items-center justify-center gap-1.5 px-4 pb-2">
              {steps.map((s, i) => (
                <button key={s.id} type="button" onClick={() => setStep(i)} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-5 bg-brand-500' : 'w-1.5 bg-stone-200'}`} aria-label={`Step ${i + 1}`} />
              ))}
            </div>
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-stone-100 bg-stone-50/80">
              <button type="button" onClick={() => close(true)} className="text-sm font-semibold text-stone-500 hover:text-stone-700">
                Dismiss
              </button>
              <div className="flex gap-2">
                <button type="button" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-sm font-semibold disabled:opacity-40">
                  <ChevronLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => (step >= steps.length - 1 ? close(true) : setStep((s) => s + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
                >
                  {step >= steps.length - 1 ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Done
                    </>
                  ) : (
                    <>
                      Next <ChevronRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>,
    document.body,
  );
}

export default PageTour;
