'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { HelpCircle, X, ChevronLeft, ChevronRight, Check } from 'lucide-react';

export type PortalTourStep = {
  id: string;
  title: string;
  body: string;
  target?: string;
  href?: string;
};

const DEFAULT_STEPS: PortalTourStep[] = [
  {
    id: 'welcome',
    title: 'Workspace portal',
    body: 'This is your organization control surface — applications, integrations, security, billing, and live usage for this tenant only.',
  },
  {
    id: 'overview',
    title: 'Organization overview',
    body: 'Live hiring and workforce metrics refresh automatically from linked Applicant Tracking and Human Resources services.',
    target: '[data-tour="portal-metrics"]',
    href: '/portal',
  },
  {
    id: 'integrations',
    title: 'Integrations',
    body: 'Review provider connection status across ATS and HRMS. Configure credentials in the product that owns each integration.',
    target: '[data-tour="portal-integrations"]',
    href: '/portal/integrations',
  },
  {
    id: 'security-posture',
    title: 'Security posture',
    body: 'At a glance: team size, single sign-on, directory sync, sessions, network restrictions, and recent audit activity for this organization.',
    target: '[data-tour="portal-security-posture"]',
    href: '/portal/settings/enterprise?tab=team',
  },
  {
    id: 'security-team',
    title: 'Team & ownership',
    body: 'Invite administrators, deactivate access, and transfer ownership. The Owner alone controls billing and privileged security changes.',
    target: '[data-tour="portal-security-team"]',
    href: '/portal/settings/enterprise?tab=team',
  },
  {
    id: 'security-sso',
    title: 'Identity & SSO',
    body: 'Connect SAML or OpenID Connect, test the IdP handshake, and review SCIM directory sync status for ATS and HRMS.',
    target: '[data-tour="portal-security-sso"]',
    href: '/portal/settings/enterprise?tab=sso',
  },
  {
    id: 'security-sessions',
    title: 'Active sessions',
    body: 'See every device signed into the portal. Revoke a single session, all other devices, or sign out everywhere when a laptop is lost.',
    target: '[data-tour="portal-security-sessions"]',
    href: '/portal/settings/enterprise?tab=sessions',
  },
  {
    id: 'security-network',
    title: 'Network controls',
    body: 'Optional IP allowlists restrict portal API access to trusted offices or VPNs. Your current address and enforcement state are shown here.',
    target: '[data-tour="portal-security-network"]',
    href: '/portal/settings/enterprise?tab=network',
  },
  {
    id: 'security-audit',
    title: 'Audit trail',
    body: 'Privileged actions for this workspace are listed for compliance review. Export CSV for your records or SIEM — never other tenants.',
    target: '[data-tour="portal-security-audit"]',
    href: '/portal/settings/enterprise?tab=audit',
  },
  {
    id: 'billing',
    title: 'Billing',
    body: 'Review plan, seat allocation, and renewal. Only the Owner can request upgrades — billing lives on its own page, separate from Security.',
    target: '[data-tour="portal-billing"]',
    href: '/portal/billing',
  },
  {
    id: 'analytics',
    title: 'Analytics',
    body: 'Live hiring and workforce metrics, linked application health, and tenant-scoped gateway performance — including traffic by app, top endpoints, and recent activity.',
    target: '[data-tour="portal-analytics"]',
    href: '/portal/analytics',
  },
];

const STORAGE_SEEN = 'portal-help-tour-seen-v4';
const PAD = 8;

type Rect = { top: number; left: number; width: number; height: number };

function wait(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

export default function PortalHelpTour({ steps = DEFAULT_STEPS }: { steps?: PortalTourStep[] }) {
  const router = useRouter();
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

  const measure = useCallback(() => {
    const cur = steps[step];
    if (!cur?.target) {
      setRect(null);
      return;
    }
    const el = document.querySelector(cur.target);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({
      top: Math.max(8, r.top - PAD),
      left: Math.max(8, r.left - PAD),
      width: Math.min(window.innerWidth - 16, r.width + PAD * 2),
      height: Math.min(window.innerHeight - 16, r.height + PAD * 2),
    });
  }, [step, steps]);

  const focusStep = useCallback(async () => {
    const id = ++runId.current;
    clearLive();
    setRect(null);
    if (!open) return;
    const cur = steps[step];
    if (!cur) return;

    if (cur.href) {
      router.push(cur.href);
      await wait(650);
    } else {
      await wait(50);
    }
    if (id !== runId.current) return;
    if (!cur.target) return;

    let el = document.querySelector(cur.target);
    if (!el) {
      await wait(400);
      if (id !== runId.current) return;
      el = document.querySelector(cur.target);
    }
    if (!el) return;

    el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    await wait(420);
    if (id !== runId.current) return;

    measure();
    el.classList.add('ops-tour-target-live');
    liveEl.current = el;
  }, [open, step, steps, clearLive, router, measure]);

  useEffect(() => {
    const seen = localStorage.getItem(STORAGE_SEEN);
    if (!seen) {
      const t = window.setTimeout(() => setOpen(true), 800);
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
  }, [open, step, focusStep]);

  useEffect(() => {
    if (!open) return;
    const onRelayout = () => measure();
    window.addEventListener('resize', onRelayout);
    window.addEventListener('scroll', onRelayout, true);
    return () => {
      window.removeEventListener('resize', onRelayout);
      window.removeEventListener('scroll', onRelayout, true);
    };
  }, [open, measure]);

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
        <div className="ops-tour-root" role="dialog" aria-modal="true" aria-labelledby="portal-tour-title">
          <button type="button" className="ops-tour-scrim" aria-label="Close tour" onClick={() => close(true)} />
          {rect && (
            <div
              className="ops-tour-ring"
              style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
            />
          )}
          <aside className="ops-tour-panel">
            <div className="ops-tour-panel-head">
              <div className="min-w-0">
                <p className="ops-tour-kicker">Guided tour · {step + 1} of {steps.length}</p>
                <h2 id="portal-tour-title" className="ops-tour-title">{current.title}</h2>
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
                />
              ))}
            </div>
            <div className="ops-tour-actions">
              <button type="button" className="ops-btn" onClick={() => close(true)}>
                Skip tour
              </button>
              <div className="flex gap-2">
                <button type="button" className="ops-btn" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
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
