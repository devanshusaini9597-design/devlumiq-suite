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
    title: 'Welcome to the Command Center',
    body: 'This is your platform operations console for this installation. Use the sidebar to move between Overview, Organizations, Licenses, and Audit — the same workflows enterprise operators expect.',
  },
  {
    id: 'metrics',
    title: 'Operational metrics',
    body: 'Registry figures come from this installation’s database. Live ATS and Live HRMS figures are pulled from connected applications. Empty registry with live activity usually means demo data has not been synced yet.',
    target: '[data-tour="metrics"]',
    tab: 'overview',
  },
  {
    id: 'tenants',
    title: 'Organization directory',
    body: 'Organizations are companies that registered on this domain. They are not software buyers on other domains. Open a row to manage plans, modules, impersonation, and suspension.',
    target: '[data-tour="tenants"]',
    tab: 'tenants',
  },
  {
    id: 'licenses',
    title: 'Vendor licenses',
    body: 'On your vendor hub, issue license keys to client installations. You will see their domain, last heartbeat, and organization count only — never their end-customer records.',
    target: '[data-tour="tab-licenses"]',
    tab: 'licenses',
  },
  {
    id: 'sync',
    title: 'Sync registry',
    body: 'Import existing ATS and HRMS organizations into the platform registry so they appear in the organization directory and can be managed from one place.',
    target: '[data-tour="sync"]',
  },
];

const STORAGE_SEEN = 'ops-help-tour-seen-v1';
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
    // Keep highlight away from the fixed help panel (right ~24rem, bottom ~280px)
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
        aria-label="Open help tour"
        title="Help & guided tour"
      >
        <HelpCircle className="w-5 h-5" />
      </button>

      {open && (
        <div className="ops-tour-root" role="dialog" aria-modal="true" aria-labelledby="ops-tour-title">
          {/* Dim only — never clips the panel. Panel is a sibling with higher z-index. */}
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
              <div>
                <p className="ops-tour-kicker">Guided tour · {step + 1} of {steps.length}</p>
                <h2 id="ops-tour-title" className="ops-tour-title">{current.title}</h2>
              </div>
              <button type="button" className="ops-icon-btn" onClick={() => close(true)} aria-label="Close tour">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="ops-tour-body">{current.body}</p>
            <div className="ops-tour-dots">
              {steps.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  className={`ops-tour-dot ${i === step ? 'is-active' : ''}`}
                  onClick={() => setStep(i)}
                  aria-label={`Step ${i + 1}`}
                />
              ))}
            </div>
            <div className="ops-tour-actions">
              <button type="button" className="ops-btn" onClick={() => close(true)}>
                Skip
              </button>
              <div className="flex gap-2">
                <button type="button" className="ops-btn" disabled={step === 0} onClick={prev}>
                  <ChevronLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button type="button" className="ops-btn ops-btn-primary" onClick={next}>
                  {step >= steps.length - 1 ? (
                    <><Check className="w-3.5 h-3.5" /> Finish</>
                  ) : (
                    <>Next <ChevronRight className="w-3.5 h-3.5" /></>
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
