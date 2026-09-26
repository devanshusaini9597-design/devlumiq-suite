'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { HelpCircle, X, ChevronLeft, ChevronRight, Check } from 'lucide-react';

export type TourStep = {
  id: string;
  title: string;
  body: string;
  target?: string;
  tab?: 'overview' | 'tenants' | 'licenses' | 'audit';
};

const DEFAULT_STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: 'Operator control plane',
    body: 'Govern every organization on this installation from one console — live posture, directory, entitlements, and a complete operator audit trail.',
  },
  {
    id: 'metrics',
    title: 'Live telemetry',
    body: 'Registry counts refresh automatically. Requisitions, candidates, and workforce figures stream from linked ATS and HRMS services so posture stays current.',
    target: '[data-tour="metrics"]',
    tab: 'overview',
  },
  {
    id: 'tenants',
    title: 'Organization directory',
    body: 'Create a customer (ATS + HRMS + admin) from this tab, or open any company to manage plans, modules, suspension, and impersonation.',
    target: '[data-tour="tenants"]',
    tab: 'tenants',
  },
  {
    id: 'licenses',
    title: 'License administration',
    body: 'Issue and revoke entitlement keys for client installations. You see domain, heartbeat, and organization count — never their end-customer records.',
    target: '[data-tour="tab-licenses"]',
    tab: 'licenses',
  },
  {
    id: 'audit',
    title: 'Audit trail',
    body: 'Every privileged operator action is recorded with time, application, organization, and actor — ready for compliance review and export.',
    target: '[data-tour="audit"]',
    tab: 'audit',
  },
];

const STORAGE_SEEN = 'ops-help-tour-seen-v2';
const PAD = 8;

type Rect = { top: number; left: number; width: number; height: number };

function wait(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

export default function OpsHelpTour({
  steps = DEFAULT_STEPS,
  onNavigateTab,
}: {
  steps?: TourStep[];
  onNavigateTab?: (tab: 'overview' | 'tenants' | 'licenses' | 'audit') => void;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const liveEl = useRef<Element | null>(null);
  const runId = useRef(0);

  const current = steps[step];

  const clearLive = useCallback(() => {
    if (liveEl.current) {
      liveEl.current.classList.remove('ops-tour-target-live');
      liveEl.current = null;
    }
  }, []);

  const focusStep = useCallback(async () => {
    const id = ++runId.current;
    clearLive();
    setRect(null);

    if (!open) return;
    const cur = steps[step];
    if (!cur) return;

    if (cur.tab) onNavigateTab?.(cur.tab);
    await wait(cur.tab ? 300 : 50);
    if (id !== runId.current) return;

    if (!cur.target) return;

    const el = document.querySelector(cur.target);
    if (!el) return;

    el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    await wait(450);
    if (id !== runId.current) return;

    el.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' });
    await wait(60);
    if (id !== runId.current) return;

    const r = el.getBoundingClientRect();
    setRect({
      top: Math.max(8, r.top - PAD),
      left: Math.max(8, r.left - PAD),
      width: Math.min(window.innerWidth - 16, r.width + PAD * 2),
      height: Math.min(window.innerHeight - 16, r.height + PAD * 2),
    });

    el.classList.add('ops-tour-target-live');
    liveEl.current = el;
  }, [open, step, steps, onNavigateTab, clearLive]);

  useEffect(() => {
    const seen = localStorage.getItem(STORAGE_SEEN);
    if (!seen) {
      const t = window.setTimeout(() => setOpen(true), 700);
      return () => window.clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (!open) {
      root.classList.remove('ops-tour-open');
      return;
    }
    const prevHtml = root.style.overflow;
    const prevBody = document.body.style.overflow;
    root.classList.add('ops-tour-open');
    root.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      root.classList.remove('ops-tour-open');
      root.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
    };
  }, [open]);

  useEffect(() => {
    void focusStep();
    if (!open) return;
    const onRelayout = () => {
      if (!liveEl.current) return;
      const r = liveEl.current.getBoundingClientRect();
      setRect({
        top: Math.max(8, r.top - PAD),
        left: Math.max(8, r.left - PAD),
        width: Math.min(window.innerWidth - 16, r.width + PAD * 2),
        height: Math.min(window.innerHeight - 16, r.height + PAD * 2),
      });
    };
    window.addEventListener('resize', onRelayout);
    window.addEventListener('scroll', onRelayout, true);
    return () => {
      window.removeEventListener('resize', onRelayout);
      window.removeEventListener('scroll', onRelayout, true);
    };
  }, [open, step, focusStep]);

  useEffect(() => () => clearLive(), [clearLive]);

  const close = (markSeen = true) => {
    runId.current += 1;
    clearLive();
    setOpen(false);
    setStep(0);
    setRect(null);
    if (markSeen) localStorage.setItem(STORAGE_SEEN, '1');
  };

  const next = () => {
    if (step >= steps.length - 1) {
      close(true);
      return;
    }
    setStep((s) => s + 1);
  };

  const prev = () => setStep((s) => Math.max(0, s - 1));

  return (
    <>
      <button
        type="button"
        className="ops-help-fab"
        onClick={() => { setStep(0); setOpen(true); }}
        aria-label="Open guided tour"
        title="Guided tour"
      >
        <HelpCircle className="w-5 h-5" />
      </button>

      {open && (
        <div className="ops-tour-root" role="dialog" aria-modal="true" aria-labelledby="ops-tour-title">
          <button type="button" className="ops-tour-scrim" aria-label="Close tour" onClick={() => close(true)} />

          {rect && (
            <div
              className="ops-tour-ring"
              style={{
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
              }}
            />
          )}

          <aside className="ops-tour-panel">
            <div className="ops-tour-panel-head">
              <div className="min-w-0">
                <p className="ops-tour-kicker">Guided tour · {step + 1} of {steps.length}</p>
                <h2 id="ops-tour-title" className="ops-tour-title">{current.title}</h2>
              </div>
              <button type="button" className="ops-icon-btn" onClick={() => close(true)} aria-label="Close tour">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="ops-tour-body">{current.body}</p>
            <div className="ops-tour-dots" role="tablist" aria-label="Tour steps">
              {steps.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  className={`ops-tour-dot ${i === step ? 'is-active' : ''}`}
                  onClick={() => setStep(i)}
                  aria-label={`Step ${i + 1}: ${s.title}`}
                  aria-current={i === step ? 'step' : undefined}
                />
              ))}
            </div>
            <div className="ops-tour-actions">
              <button type="button" className="ops-btn" onClick={() => close(true)}>
                Skip tour
              </button>
              <div className="flex gap-2">
                <button type="button" className="ops-btn" disabled={step === 0} onClick={prev}>
                  <ChevronLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button type="button" className="ops-btn ops-btn-primary ops-tour-next" onClick={next}>
                  {step >= steps.length - 1 ? (
                    <><Check className="w-3.5 h-3.5" /> Finish</>
                  ) : (
                    <>Continue <ChevronRight className="w-3.5 h-3.5" /></>
                  )}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
