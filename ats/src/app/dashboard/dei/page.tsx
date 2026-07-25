'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, Download, Loader2, AlertTriangle, EyeOff, Bell, FormInput, Users,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { PermissionGate } from '@/components/PermissionGate';

interface FunnelStage {
  stage: string;
  total: number;
  breakdown: { gender: Record<string, number>; ethnicity: Record<string, number> };
}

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

export default function DeiDashboardPage() {
  const toast = useToast();
  const [funnel, setFunnel] = useState<FunnelStage[]>([]);
  const [alert, setAlert] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({
    blindScreeningEnabled: false,
    diverseSlateAlerts: false,
    selfIdFormEnabled: true,
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, sRes] = await Promise.all([
        fetch('/api/dei/metrics', { credentials: 'include' }),
        fetch('/api/dei/settings', { credentials: 'include' }),
      ]);
      const m = await mRes.json().catch(() => ({}));
      const s = await sRes.json().catch(() => ({}));
      if (mRes.ok) {
        setFunnel(m.funnel ?? []);
        setAlert(m.alert?.message ?? null);
      } else {
        toast.error('Error', m.error || 'Failed to load DEI metrics');
      }
      if (sRes.ok && s.settings) setSettings(s.settings);
    } catch {
      toast.error('Error', 'Failed to load DEI dashboard');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSettings = async (patch: Partial<typeof settings>) => {
    setSaving(true);
    try {
      const next = { ...settings, ...patch };
      const res = await fetch('/api/dei/settings', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed');
      setSettings(data.settings);
      toast.success('Saved', 'DEI settings updated');
      await load();
    } catch (e: unknown) {
      toast.error('Error', e instanceof Error ? e.message : 'Failed');
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = async () => {
    const res = await fetch('/api/dei/metrics', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!res.ok) {
      toast.error('Export failed', 'Admin/compliance access required');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ofccp-eeo-aggregate-export.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxTotal = useMemo(
    () => Math.max(1, ...funnel.map((f) => f.total)),
    [funnel],
  );

  const totalDisclosed = useMemo(
    () => funnel.reduce((sum, f) => sum + f.total, 0),
    [funnel],
  );

  return (
    <PermissionGate
      permission="MANAGE_SETTINGS"
      fallback={
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          DEI & bias analytics are restricted to users with settings/compliance access.
        </div>
      }
    >
      <PageShell>
        <PageHeader
          icon={Shield}
          title="DEI & bias analytics"
          subtitle="Aggregate, opt-in self-ID only — separated from hiring decisions"
        >
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => void exportCsv()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700 hover:border-brand-300 hover:text-brand-700 shadow-[var(--shadow-card)]"
          >
            <Download className="w-4 h-4" /> OFCCP / EEO-1 export
          </motion.button>
        </PageHeader>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              label: 'Blind screening',
              value: settings.blindScreeningEnabled ? 'On' : 'Off',
              tone: settings.blindScreeningEnabled ? 'brand' : 'muted',
            },
            {
              label: 'Slate alerts',
              value: settings.diverseSlateAlerts ? 'On' : 'Off',
              tone: settings.diverseSlateAlerts ? 'brand' : 'muted',
            },
            {
              label: 'Disclosed records',
              value: loading ? '…' : String(totalDisclosed),
              tone: 'neutral',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-stone-200 bg-white px-4 py-3.5 shadow-[var(--shadow-card)]"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">{stat.label}</p>
              <p
                className={`text-2xl font-bold mt-1 tracking-tight ${
                  stat.tone === 'brand' ? 'text-brand-700' : 'text-stone-900'
                }`}
              >
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <section className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-stone-900">Fair hiring controls</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                These settings affect review UI and voluntary data collection — never individual decisions.
              </p>
            </div>
            {saving && (
              <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving…
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            <SettingToggle
              checked={settings.blindScreeningEnabled}
              disabled={saving}
              onChange={(v) => void saveSettings({ blindScreeningEnabled: v })}
              icon={EyeOff}
              title="Blind screening mode"
              description="Mask name, photo, and LinkedIn in review UI until shortlist"
            />
            <SettingToggle
              checked={settings.diverseSlateAlerts}
              disabled={saving}
              onChange={(v) => void saveSettings({ diverseSlateAlerts: v })}
              icon={Bell}
              title="Diverse-slate alerts"
              description="Notify when interview-stage slate lacks disclosed diversity"
            />
            <SettingToggle
              checked={settings.selfIdFormEnabled}
              disabled={saving}
              onChange={(v) => void saveSettings({ selfIdFormEnabled: v })}
              icon={FormInput}
              title="Voluntary self-ID form"
              description="Optional demographics on applications — stored separately from hiring"
            />
          </div>
          <p className="text-xs text-stone-500 px-1">
            Self-ID is optional, stored in a separate table, and must not be used for individual hiring decisions.
          </p>
        </section>

        {alert && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 to-orange-50/40 px-4 py-3.5 text-sm text-amber-950 flex gap-3 shadow-[var(--shadow-card)]"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-700" />
            </div>
            <div className="min-w-0 pt-1">
              <p className="font-semibold text-amber-900 text-sm">Slate alert</p>
              <p className="text-amber-800/90 text-sm mt-0.5 leading-relaxed">{alert}</p>
            </div>
          </motion.div>
        )}

        <section className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-bold text-stone-900">Diversity funnel</h2>
              <p className="text-xs text-stone-500 mt-0.5">Disclosed self-ID only · aggregate counts</p>
            </div>
            <Users className="w-4 h-4 text-stone-300" />
          </div>

          {loading ? (
            <div className="py-14 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
            </div>
          ) : funnel.length === 0 ? (
            <EmptyState
              icon={Shield}
              message="No self-ID data yet"
              subMessage="Aggregate funnel appears once candidates voluntarily complete the self-identification form on applications."
              className="py-10"
            />
          ) : (
            <div className="space-y-3">
              {funnel.map((f, i) => {
                const pct = Math.round((f.total / maxTotal) * 100);
                const ethnicityBuckets = Object.keys(f.breakdown.ethnicity).length;
                const genderBuckets = Object.keys(f.breakdown.gender).length;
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
                        <p className="text-sm font-semibold text-stone-900 capitalize truncate">
                          {f.stage.replace(/_/g, ' ')}
                        </p>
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
                    <p className="text-[11px] text-stone-500 mt-2">
                      {genderBuckets} gender · {ethnicityBuckets} ethnicity bucket{ethnicityBuckets === 1 ? '' : 's'}
                    </p>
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
