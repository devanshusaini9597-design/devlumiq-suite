'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, X, ChevronLeft, ChevronRight, Check } from 'lucide-react';

export type PipelineTourStep = {
  id: string;
  title: string;
  body: string;
  target?: string;
};

const DEFAULT_STEPS: PipelineTourStep[] = [
  {
    id: 'welcome',
    title: 'Pipeline board',
    body: 'Each row is one candidate application. Stages run left to right — click a stage to move them forward. Nothing is static: rows load from live applications.',
  },
  {
    id: 'filters',
    title: 'Filter & density',
    body: 'Filter by open position and choose how many candidate rows to show per page. Status columns match the statuses you manage on Candidates.',
    target: '[data-tour="pipeline-filters"]',
  },
  {
    id: 'stats',
    title: 'Stage counts',
    body: 'These chips show live counts per stage across the filtered jobs. Drag sideways if there are more stages than fit on screen.',
    target: '[data-tour="pipeline-stats"]',
  },
  {
    id: 'rows',
    title: 'One row per candidate',
    body: 'Every application is its own row: name, job, and a stage track. The highlighted stage is where they are now — click another stage to advance.',
    target: '[data-tour="pipeline-rows"]',
  },
  {
    id: 'add',
    title: 'Add to pipeline',
    body: 'Use Add to pipeline to place an existing candidate on a job at a starting stage. Careers apply and Add Candidate with a job also create rows here automatically.',
    target: '[data-tour="pipeline-add"]',
  },
];

const STORAGE_SEEN = 'ats-pipeline-tour-seen-v1';
const PAD = 8;

type Rect = { top: number; left: number; width: number; height: number };

function wait(ms: number) {
  return new Promise<void>((r) => window.setTimeout(r, ms));
}

export function PipelineTour({ steps = DEFAULT_STEPS }: { steps?: PipelineTourStep[] }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const liveEl = useRef<Element | null>(null);
  const runId = useRef(0);

  const current = steps[step];

  const clearLive = useCallback(() => {
    if (liveEl.current) {
      liveEl.current.classList.remove('pipeline-tour-target-live');
      liveEl.current = null;
    }
  }, []);

  const close = useCallback(
    (markSeen: boolean) => {
      setOpen(false);
      setRect(null);
      clearLive();
      if (markSeen) {
        try {
          localStorage.setItem(STORAGE_SEEN, '1');
        } catch {
          /* ignore */
        }
      }
    },
    [clearLive],
  );

  const focusTarget = useCallback(async () => {
    const id = ++runId.current;
    clearLive();
    setRect(null);
    if (!open) return;
    const cur = steps[step];
    if (!cur?.target) return;

    await wait(80);
    if (id !== runId.current) return;
    const el = document.querySelector(cur.target);
    if (!el) return;

    el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    await wait(400);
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
  }, [open, step, steps, clearLive]);

  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_SEEN)) {
        setStep(0);
        setOpen(true);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void focusTarget();
    return () => clearLive();
  }, [focusTarget, clearLive]);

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

  const next = () => {
    if (step >= steps.length - 1) {
      close(true);
      return;
    }
    setStep((s) => s + 1);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      {/* Bottom-right FAB */}
      <button
        type="button"
        onClick={() => {
          setStep(0);
          setOpen(true);
        }}
        className="fixed bottom-6 right-6 z-[80] w-12 h-12 rounded-full bg-gradient-to-br from-brand-600 to-teal-600 text-white shadow-xl shadow-brand-500/30 flex items-center justify-center hover:scale-105 transition-transform"
        aria-label="Take a tour"
        title="Take a tour"
      >
        <HelpCircle className="w-5 h-5" />
      </button>
      {/* Top-right secondary */}
      <button
        type="button"
        onClick={() => {
          setStep(0);
          setOpen(true);
        }}
        className="fixed top-[4.75rem] right-5 z-[70] hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-brand-200 bg-white/95 text-brand-700 text-xs font-semibold shadow-md hover:bg-brand-50 backdrop-blur"
        aria-label="Take a tour"
      >
        <HelpCircle className="w-3.5 h-3.5" />
        Take a tour
      </button>

      {open && (
        <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-stone-900/40 backdrop-blur-[2px]"
            aria-label="Close tour"
            onClick={() => close(true)}
          />
          {rect && (
            <div
              className="absolute rounded-2xl ring-2 ring-brand-400 ring-offset-2 ring-offset-transparent pointer-events-none shadow-[0_0_0_9999px_rgba(28,25,23,0.35)]"
              style={{
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
              }}
            />
          )}
          <aside className="absolute bottom-6 right-6 w-[min(100%-2rem,22rem)] rounded-2xl border border-stone-200 bg-white shadow-2xl overflow-hidden">
            <div className="px-4 py-3 bg-gradient-to-r from-brand-600 to-teal-600 flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                  Guided tour · {step + 1} of {steps.length}
                </p>
                <h2 className="text-base font-bold text-white mt-0.5">{current?.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => close(true)}
                className="p-1.5 rounded-lg text-white/80 hover:bg-white/15"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="px-4 py-3 text-sm text-stone-600 leading-relaxed">{current?.body}</p>
            <div className="flex items-center justify-center gap-1.5 px-4 pb-2">
              {steps.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === step ? 'w-5 bg-brand-500' : 'w-1.5 bg-stone-200'
                  }`}
                  aria-label={`Step ${i + 1}`}
                />
              ))}
            </div>
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-stone-100 bg-stone-50/80">
              <button
                type="button"
                onClick={() => close(true)}
                className="text-sm font-semibold text-stone-500 hover:text-stone-800"
              >
                Skip
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-sm font-semibold text-stone-700 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={next}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-brand-600 to-teal-600 text-white text-sm font-semibold"
                >
                  {step >= steps.length - 1 ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Finish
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
