'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, Download, Loader2, AlertTriangle, EyeOff, Bell, FormInput, Users,
  Crown, RefreshCw, RotateCcw,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import StatCard from '@/components/ui/StatCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { PermissionGate } from '@/components/PermissionGate';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';
import PremiumSelect from '@/components/ui/PremiumSelect';

interface FunnelStage {
  stage: string;
  total: number;
  breakdown: {
    gender: Record<string, number>;
    ethnicity: Record<string, number>;
    veterans?: Record<string, number>;
    disability?: Record<string, number>;
  };
}

type DeiSettings = {
  blindScreeningEnabled: boolean;
  diverseSlateAlerts: boolean;
  selfIdFormEnabled: boolean;
};

const DIMENSIONS = [
  { value: 'gender', label: 'Gender', description: 'Disclosed gender identity' },
  { value: 'ethnicity', label: 'Ethnicity', description: 'Disclosed ethnicity buckets' },
  { value: 'veterans', label: 'Veteran status', description: 'Protected veteran disclosure' },
  { value: 'disability', label: 'Disability', description: 'Voluntary disability disclosure' },
] as const;

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'DEI analytics operations',
    body: 'This workspace reports aggregate, opt-in self-identification only. It is separated from individual hiring decisions and scoring.',
    target: '[data-tour="dei-header"]',
  },
  {
    id: 'controls',
    title: 'Fair hiring controls',
    body: 'Blind screening, slate alerts, and the voluntary form are live organisation settings. Each toggle persists immediately.',
    target: '[data-tour="dei-controls"]',
  },
  {
    id: 'scope',
    title: 'Scope and dimension',
    body: 'Filter the funnel by requisition and choose which disclosed dimension to inspect. Charts update as soon as the selection changes.',
    target: '[data-tour="dei-scope"]',
  },
  {
    id: 'funnel',
    title: 'Aggregate funnel',
    body: 'Stage totals and bucket counts come from consented self-ID records. Export produces an OFCCP / EEO-1 style aggregate file.',
    target: '[data-tour="dei-funnel"]',
  },
];

function SettingToggle({
  checked,
  disabled,
  onChange,
  icon: Icon,
  title,
  description,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
  icon: typeof EyeOff;
  title: string;
  description: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`w-full text-left flex items-start gap-4 p-4 rounded-2xl border transition-all duration-200 disabled:opacity-60 ${
        checked
          ? 'border-brand-200 bg-gradient-to-br from-brand-50/80 to-white shadow-[var(--shadow-card)]'
          : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/80'
      }`}
    >
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
          checked ? 'bg-brand-600 text-white shadow-md shadow-brand-500/25' : 'bg-stone-100 text-stone-500'
        }`}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0 pt-0.5">
        <p className="text-sm font-semibold text-stone-900">{title}</p>
        <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">{description}</p>
      </div>
      <span
        role="switch"
        aria-checked={checked}
        className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex-shrink-0 mt-1 ${
          checked ? 'bg-brand-500' : 'bg-stone-300'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}

function formatStage(stage: string) {
  return stage.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function DeiDashboardPage() {
  const toast = useToast();
  const [funnel, setFunnel] = useState<FunnelStage[]>([]);
  const [alert, setAlert] = useState<string | null>(null);
  const [disclosedCount, setDisclosedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<DeiSettings>({
    blindScreeningEnabled: false,
    diverseSlateAlerts: false,
    selfIdFormEnabled: true,
  });
  const [saving, setSaving] = useState(false);
  const [jobs, setJobs] = useState<Array<{ id: string; title: string; department?: string | null }>>([]);
  const [jobId, setJobId] = useState('');
  const [dimension, setDimension] = useState<(typeof DIMENSIONS)[number]['value']>('ethnicity');

  const loadSettings = useCallback(async () => {
    const sRes = await fetch('/api/dei/settings', { credentials: 'include' });
    const s = await sRes.json().catch(() => ({}));
    if (sRes.ok && s.settings) {
      setSettings({
        blindScreeningEnabled: !!s.settings.blindScreeningEnabled,
        diverseSlateAlerts: !!s.settings.diverseSlateAlerts,
        selfIdFormEnabled: s.settings.selfIdFormEnabled !== false,
      });
    }
  }, []);

  const loadMetrics = useCallback(async (scopeJobId = jobId) => {
    const qs = scopeJobId ? `?jobId=${encodeURIComponent(scopeJobId)}` : '';
    const mRes = await fetch(`/api/dei/metrics${qs}`, { credentials: 'include' });
    const m = await mRes.json().catch(() => ({}));
    if (!mRes.ok) throw new Error(m.error || 'Unable to load DEI metrics');
    setFunnel(m.funnel ?? []);
    setAlert(m.alert?.message ?? null);
    setDisclosedCount(typeof m.disclosedCount === 'number' ? m.disclosedCount : 0);
  }, [jobId]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([loadSettings(), loadMetrics(jobId)]);
    } catch (e: unknown) {
      toast.error('Unable to load DEI analytics', e instanceof Error ? e.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }, [jobId, loadMetrics, loadSettings, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    fetch('/api/jobs', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setJobs((d?.jobs ?? []).map((j: { id: string; title: string; department?: string | null }) => ({
        id: j.id,
        title: j.title,
        department: j.department,
      }))))
      .catch(() => {});
  }, []);

  const saveSettings = async (patch: Partial<DeiSettings>) => {
    setSaving(true);
    const previous = settings;
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      const res = await fetch('/api/dei/settings', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to update settings');
      setSettings({
        blindScreeningEnabled: !!data.settings.blindScreeningEnabled,
        diverseSlateAlerts: !!data.settings.diverseSlateAlerts,
        selfIdFormEnabled: data.settings.selfIdFormEnabled !== false,
      });
      toast.success('Controls updated');
      await loadMetrics(jobId);
    } catch (e: unknown) {
      setSettings(previous);
      toast.error('Unable to update controls', e instanceof Error ? e.message : 'Request failed');
    } finally {
      setSaving(false);
    }
  };

  const resetSettings = async () => {
    await saveSettings({
      blindScreeningEnabled: false,
      diverseSlateAlerts: false,
      selfIdFormEnabled: true,
    });
  };

  const exportCsv = async () => {
    const res = await fetch('/api/dei/metrics', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: jobId || undefined }),
    });
    if (!res.ok) {
      toast.error('Export unsuccessful', 'Compliance access is required to generate the aggregate file');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ofccp-eeo-aggregate-export.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Aggregate export downloaded');
  };

  const maxTotal = useMemo(() => Math.max(1, ...funnel.map((f) => f.total)), [funnel]);
  const totalDisclosed = useMemo(() => funnel.reduce((sum, f) => sum + f.total, 0), [funnel]);
  const activeStages = funnel.filter((f) => f.total > 0);

  return (
    <PermissionGate
      permission="MANAGE_SETTINGS"
      fallback={
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          DEI analytics are restricted to users with settings and compliance access.
        </div>
      }
    >
      <PageShell>
        <PageTour steps={TOUR_STEPS} storageKey="ats-dei-tour-seen-v1" />

        <div data-tour="dei-header">
          <PageHeader
            icon={Shield}
            title="DEI analytics operations"
            subtitle="Aggregate, opt-in self-identification only — stored separately from hiring decisions and never used to score an individual."
          >
            <span className="px-2 py-0.5 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-700 rounded-lg text-xs font-bold">
              <Crown className="w-3 h-3 inline mr-1" />Enterprise
            </span>
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-600"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => void exportCsv()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700 hover:border-brand-300 hover:text-brand-700"
            >
              <Download className="w-4 h-4" /> Export aggregate file
            </motion.button>
          </PageHeader>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            label="Blind screening"
            value={settings.blindScreeningEnabled ? 'On' : 'Off'}
            icon={EyeOff}
            iconClassName={settings.blindScreeningEnabled ? 'text-brand-600 bg-brand-50' : 'text-stone-500 bg-stone-50'}
            sub="Review UI"
          />
          <StatCard
            label="Slate alerts"
            value={settings.diverseSlateAlerts ? 'On' : 'Off'}
            icon={Bell}
            iconClassName={settings.diverseSlateAlerts ? 'text-amber-600 bg-amber-50' : 'text-stone-500 bg-stone-50'}
            sub="Interview stage"
          />
          <StatCard
            label="Voluntary form"
            value={settings.selfIdFormEnabled ? 'Enabled' : 'Disabled'}
            icon={FormInput}
            iconClassName={settings.selfIdFormEnabled ? 'text-emerald-600 bg-emerald-50' : 'text-stone-500 bg-stone-50'}
            sub="Careers apply"
          />
          <StatCard
            label="Disclosed records"
            value={loading ? '—' : disclosedCount || totalDisclosed}
            icon={Users}
            iconClassName="text-sky-600 bg-sky-50"
            sub="Opt-in only"
          />
        </div>

        <section data-tour="dei-controls" className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-stone-900">Fair hiring controls</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Updates persist immediately. These settings affect review UI and voluntary collection — never an individual decision.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {saving && (
                <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving
                </span>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => void resetSettings()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset defaults
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            <SettingToggle
              checked={settings.blindScreeningEnabled}
              disabled={saving}
              onChange={(v) => void saveSettings({ blindScreeningEnabled: v })}
              icon={EyeOff}
              title="Blind screening mode"
              description="Mask name, photograph, and LinkedIn in review until the candidate is shortlisted."
            />
            <SettingToggle
              checked={settings.diverseSlateAlerts}
              disabled={saving}
              onChange={(v) => void saveSettings({ diverseSlateAlerts: v })}
              icon={Bell}
              title="Diverse-slate alerts"
              description="Notify when an interview slate lacks disclosed demographic diversity (aggregate only)."
            />
            <SettingToggle
              checked={settings.selfIdFormEnabled}
              disabled={saving}
              onChange={(v) => void saveSettings({ selfIdFormEnabled: v })}
              icon={FormInput}
              title="Voluntary self-identification form"
              description="Optional demographics on applications — stored separately from the hiring record."
            />
          </div>
        </section>

        {alert && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 to-orange-50/40 px-4 py-3.5 text-sm text-amber-950 flex gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-700" />
            </div>
            <div className="min-w-0 pt-1">
              <p className="font-semibold text-amber-900 text-sm">Slate notice</p>
              <p className="text-amber-800/90 text-sm mt-0.5 leading-relaxed">{alert}</p>
            </div>
          </motion.div>
        )}

        <section data-tour="dei-scope" className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-[var(--shadow-card)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">Requisition scope</label>
              <PremiumSelect
                value={jobId}
                onChange={setJobId}
                options={jobs.map((j) => ({
                  value: j.id,
                  label: j.title,
                  description: j.department || 'Open requisition',
                }))}
                allowEmpty
                emptyLabel="All requisitions"
                placeholder="All requisitions"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-1.5">Disclosed dimension</label>
              <PremiumSelect
                value={dimension}
                onChange={(v) => setDimension(v as typeof dimension)}
                options={[...DIMENSIONS]}
              />
            </div>
          </div>
        </section>

        <section data-tour="dei-funnel" className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-bold text-stone-900">Diversity funnel</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Disclosed self-identification only · {DIMENSIONS.find((d) => d.value === dimension)?.label} view
                {jobId ? ` · ${jobs.find((j) => j.id === jobId)?.title}` : ' · organisation-wide'}
              </p>
            </div>
            <Users className="w-4 h-4 text-stone-300" />
          </div>

          {loading ? (
            <div className="py-14 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
            </div>
          ) : activeStages.length === 0 ? (
            <EmptyState
              icon={Shield}
              message="No disclosed self-identification in this scope"
              subMessage="The aggregate funnel appears once candidates voluntarily complete the form on applications."
              className="py-10"
            />
          ) : (
            <div className="space-y-3">
              {funnel.map((f, i) => {
                const pct = Math.round((f.total / maxTotal) * 100);
                const buckets = Object.entries(f.breakdown[dimension] || {});
                return (
                  <motion.div
                    key={f.stage}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="rounded-xl border border-stone-100 bg-stone-50/80 p-3.5 sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-3 mb-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-500 flex items-center justify-center flex-shrink-0">
                          {i + 1}
                        </span>
                        <p className="text-sm font-semibold text-stone-900 truncate">{formatStage(f.stage)}</p>
                      </div>
                      <p className="text-xl font-bold text-stone-900 tabular-nums tracking-tight">{f.total}</p>
                    </div>
                    <div className="h-2 rounded-full bg-stone-200/80 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-600"
                      />
                    </div>
                    {buckets.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {buckets.map(([label, count]) => (
                          <span key={label} className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white border border-stone-200 text-stone-600">
                            {label.replace(/_/g, ' ')} · {count}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-stone-400 mt-2">No disclosed values for this dimension at this stage.</p>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>
      </PageShell>
    </PermissionGate>
  );
}
