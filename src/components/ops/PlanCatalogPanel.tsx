'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, Save, RotateCcw, Tags } from 'lucide-react';
import type { SaasPlan, SaasPlanId, SaasPlanCatalogOverrides } from '@/lib/saas-plans';
import { SAAS_PLAN_ORDER, formatMkd } from '@/lib/saas-plans';

export default function PlanCatalogPanel({ onFlash }: { onFlash: (msg: string) => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resolved, setResolved] = useState<Record<SaasPlanId, SaasPlan> | null>(null);
  const [defaults, setDefaults] = useState<Record<SaasPlanId, SaasPlan> | null>(null);
  const [draft, setDraft] = useState<Record<SaasPlanId, {
    name: string;
    description: string;
    monthlyPrice: string;
    yearlyPrice: string;
    maxUsers: string;
    maxJobs: string;
    maxEmployees: string;
    popular: boolean;
    stripePriceIdMonthly: string;
    stripePriceIdYearly: string;
  }>>({} as never);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [active, setActive] = useState<SaasPlanId>('STARTER');

  const hydrate = useCallback((plans: Record<SaasPlanId, SaasPlan>) => {
    const next = {} as typeof draft;
    for (const id of SAAS_PLAN_ORDER) {
      const p = plans[id];
      next[id] = {
        name: p.name,
        description: p.description,
        monthlyPrice: String(p.monthlyPrice),
        yearlyPrice: String(p.yearlyPrice),
        maxUsers: String(p.limits.maxUsers),
        maxJobs: String(p.limits.maxJobs),
        maxEmployees: String(p.limits.maxEmployees),
        popular: !!p.popular,
        stripePriceIdMonthly: p.stripePriceIdMonthly || '',
        stripePriceIdYearly: p.stripePriceIdYearly || '',
      };
    }
    setDraft(next);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/platform/super-admin/plans', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onFlash(data.error || 'Could not load plan catalog');
        return;
      }
      setResolved(data.resolved);
      setDefaults(data.defaults);
      setUpdatedAt(data.updatedAt || null);
      hydrate(data.resolved);
    } finally {
      setLoading(false);
    }
  }, [hydrate, onFlash]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    setSaving(true);
    try {
      const overrides: SaasPlanCatalogOverrides = {};
      for (const id of SAAS_PLAN_ORDER) {
        const d = draft[id];
        const base = defaults?.[id];
        if (!d || !base) continue;
        overrides[id] = {
          name: d.name.trim() || base.name,
          description: d.description.trim() || base.description,
          monthlyPrice: Number(d.monthlyPrice) || 0,
          yearlyPrice: Number(d.yearlyPrice) || 0,
          popular: d.popular,
          stripePriceIdMonthly: d.stripePriceIdMonthly.trim(),
          stripePriceIdYearly: d.stripePriceIdYearly.trim(),
          limits: {
            maxUsers: Number(d.maxUsers),
            maxJobs: Number(d.maxJobs),
            maxEmployees: Number(d.maxEmployees),
          },
        };
      }
      const res = await fetch('/api/platform/super-admin/plans', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ overrides }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onFlash(data.error || 'Save failed');
        return;
      }
      setResolved(data.resolved);
      hydrate(data.resolved);
      onFlash(
        data.synced?.ats && data.synced?.hrms
          ? 'Plan catalog saved. Limits synced to ATS + HRMS. Checkout uses Stripe Price IDs below (or env).'
          : 'Plan catalog saved. Marketing prices updated — check ATS/HRMS sync if apps were offline.',
      );
      void load();
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    if (!window.confirm('Reset all plan prices and limits to code defaults?')) return;
    setSaving(true);
    try {
      const res = await fetch('/api/platform/super-admin/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onFlash(data.error || 'Reset failed');
        return;
      }
      setResolved(data.resolved);
      hydrate(data.resolved);
      onFlash('Plan catalog reset to defaults.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !resolved) {
    return (
      <div className="ops-card p-8 flex items-center justify-center gap-2 text-sm" style={{ color: 'var(--ops-fg-muted)' }}>
        <Loader2 className="w-4 h-4 animate-spin" /> Loading plan catalog…
      </div>
    );
  }

  const d = draft[active];

  return (
    <div className="space-y-5" data-tour="plan-cms">
      <div className="ops-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--ops-fg)' }}>
              <Tags className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
              SaaS plan catalog
            </h3>
            <p className="text-xs mt-1 max-w-xl" style={{ color: 'var(--ops-fg-muted)' }}>
              Edit MKD list prices, names, seat limits, and Stripe Price IDs. Limits sync to ATS + HRMS on save.
              Checkout charges follow the Stripe Price IDs (CMS fields override env when set).
            </p>
            {updatedAt && (
              <p className="text-[11px] mt-2" style={{ color: 'var(--ops-fg-subtle)' }}>
                Last saved {new Date(updatedAt).toLocaleString()}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="ops-btn text-xs" onClick={() => void load()} disabled={saving}>
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button type="button" className="ops-btn text-xs" onClick={() => void reset()} disabled={saving}>
              <RotateCcw className="w-3.5 h-3.5" /> Reset defaults
            </button>
            <button type="button" className="ops-btn ops-btn-primary text-xs" onClick={() => void save()} disabled={saving}>
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save catalog
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-5">
          {SAAS_PLAN_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setActive(id)}
              className={`ops-btn text-xs ${active === id ? 'ops-btn-primary' : ''}`}
            >
              {resolved[id].name}
              <span className="opacity-70 ml-1">{formatMkd(resolved[id].monthlyPrice)}</span>
            </button>
          ))}
        </div>

        {d && (
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block text-xs space-y-1">
              <span style={{ color: 'var(--ops-fg-muted)' }}>Display name</span>
              <input
                className="ops-input w-full"
                value={d.name}
                onChange={(e) => setDraft((prev) => ({ ...prev, [active]: { ...prev[active], name: e.target.value } }))}
              />
            </label>
            <label className="block text-xs space-y-1 sm:col-span-2">
              <span style={{ color: 'var(--ops-fg-muted)' }}>Description</span>
              <textarea
                className="ops-input w-full min-h-[72px]"
                value={d.description}
                onChange={(e) => setDraft((prev) => ({ ...prev, [active]: { ...prev[active], description: e.target.value } }))}
              />
            </label>
            <label className="block text-xs space-y-1">
              <span style={{ color: 'var(--ops-fg-muted)' }}>Monthly price (MKD)</span>
              <input
                type="number"
                min={0}
                className="ops-input w-full"
                value={d.monthlyPrice}
                onChange={(e) => setDraft((prev) => ({ ...prev, [active]: { ...prev[active], monthlyPrice: e.target.value } }))}
              />
            </label>
            <label className="block text-xs space-y-1">
              <span style={{ color: 'var(--ops-fg-muted)' }}>Yearly price (MKD)</span>
              <input
                type="number"
                min={0}
                className="ops-input w-full"
                value={d.yearlyPrice}
                onChange={(e) => setDraft((prev) => ({ ...prev, [active]: { ...prev[active], yearlyPrice: e.target.value } }))}
              />
            </label>
            <label className="block text-xs space-y-1">
              <span style={{ color: 'var(--ops-fg-muted)' }}>Max users (-1 = unlimited)</span>
              <input
                type="number"
                className="ops-input w-full"
                value={d.maxUsers}
                onChange={(e) => setDraft((prev) => ({ ...prev, [active]: { ...prev[active], maxUsers: e.target.value } }))}
              />
            </label>
            <label className="block text-xs space-y-1">
              <span style={{ color: 'var(--ops-fg-muted)' }}>Max jobs (-1 = unlimited)</span>
              <input
                type="number"
                className="ops-input w-full"
                value={d.maxJobs}
                onChange={(e) => setDraft((prev) => ({ ...prev, [active]: { ...prev[active], maxJobs: e.target.value } }))}
              />
            </label>
            <label className="block text-xs space-y-1">
              <span style={{ color: 'var(--ops-fg-muted)' }}>Max employees (-1 = unlimited)</span>
              <input
                type="number"
                className="ops-input w-full"
                value={d.maxEmployees}
                onChange={(e) => setDraft((prev) => ({ ...prev, [active]: { ...prev[active], maxEmployees: e.target.value } }))}
              />
            </label>
            <label className="block text-xs space-y-1">
              <span style={{ color: 'var(--ops-fg-muted)' }}>Stripe Price ID (monthly)</span>
              <input
                className="ops-input w-full font-mono text-[11px]"
                placeholder="price_..."
                value={d.stripePriceIdMonthly}
                onChange={(e) => setDraft((prev) => ({ ...prev, [active]: { ...prev[active], stripePriceIdMonthly: e.target.value } }))}
              />
            </label>
            <label className="block text-xs space-y-1">
              <span style={{ color: 'var(--ops-fg-muted)' }}>Stripe Price ID (yearly)</span>
              <input
                className="ops-input w-full font-mono text-[11px]"
                placeholder="price_... (optional)"
                value={d.stripePriceIdYearly}
                onChange={(e) => setDraft((prev) => ({ ...prev, [active]: { ...prev[active], stripePriceIdYearly: e.target.value } }))}
              />
            </label>
            <label className="flex items-center gap-2 text-xs mt-6" style={{ color: 'var(--ops-fg)' }}>
              <input
                type="checkbox"
                checked={d.popular}
                onChange={(e) => setDraft((prev) => ({ ...prev, [active]: { ...prev[active], popular: e.target.checked } }))}
              />
              Mark as “Most popular” on pricing page
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
