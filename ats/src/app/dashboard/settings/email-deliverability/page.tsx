'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Loader2,
  MailWarning,
  Plus,
  Trash2,
  Search,
  RefreshCw,
  Shield,
  Mail,
  AlertTriangle,
  CheckCircle2,
  MoreVertical,
  Ban,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'header',
    title: 'Email deliverability',
    body: 'Protect sender reputation by suppressing bounced and complained addresses before outbound mail is attempted.',
    target: '[data-tour="ed-header"]',
  },
  {
    id: 'stats',
    title: 'Suppression metrics',
    body: 'Totals for suppressed addresses, bounces, complaints, and manual blocks update as events arrive from your mail provider.',
    target: '[data-tour="ed-stats"]',
  },
  {
    id: 'manual',
    title: 'Manual suppression',
    body: 'Add known bad addresses proactively so they never receive outreach from this organisation.',
    target: '[data-tour="ed-manual"]',
  },
  {
    id: 'table',
    title: 'Suppression list',
    body: 'Search and filter suppressed recipients, then lift a suppression when an address should receive mail again.',
    target: '[data-tour="ed-table"]',
  },
];

type Suppression = {
  id: string;
  email: string;
  reason: string;
  source: string;
  suppressedAt: string;
};

const thClass =
  'text-left py-3 px-3 text-xs font-bold text-stone-600 uppercase tracking-wider border border-stone-200 bg-stone-50 whitespace-nowrap';
const tdClass = 'py-3 px-3 text-sm border border-stone-200 align-middle';

const REASON_STYLE: Record<string, string> = {
  bounce: 'bg-amber-50 text-amber-800 border-amber-100',
  complaint: 'bg-red-50 text-red-700 border-red-100',
  manual: 'bg-stone-100 text-stone-700 border-stone-200',
  hard_bounce: 'bg-red-50 text-red-700 border-red-100',
  soft_bounce: 'bg-amber-50 text-amber-800 border-amber-100',
};

export default function EmailDeliverabilityPage() {
  const { hasPermission, loading: authLoading } = useAuth();
  const canManage = hasPermission('MANAGE_INTEGRATIONS');
  const toast = useToast();

  const [items, setItems] = useState<Suppression[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [reasonFilter, setReasonFilter] = useState('ALL');
  const [liftId, setLiftId] = useState<string | null>(null);
  const [lifting, setLifting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/settings/email-suppressions?take=200', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to load');
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Could not load suppressions');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canManage) void load();
    else setLoading(false);
  }, [load, canManage]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((row) => {
      const matchesSearch =
        !q ||
        row.email.toLowerCase().includes(q) ||
        row.reason.toLowerCase().includes(q) ||
        row.source.toLowerCase().includes(q);
      const matchesReason = reasonFilter === 'ALL' || row.reason === reasonFilter;
      return matchesSearch && matchesReason;
    });
  }, [items, search, reasonFilter]);

  const stats = useMemo(() => {
    const bounce = items.filter((i) => /bounce/i.test(i.reason)).length;
    const complaint = items.filter((i) => /complaint/i.test(i.reason)).length;
    const manual = items.filter((i) => /manual/i.test(i.reason)).length;
    return { bounce, complaint, manual };
  }, [items]);

  const reasonOptions = useMemo(() => {
    const reasons = Array.from(new Set(items.map((i) => i.reason).filter(Boolean)));
    return [
      { value: 'ALL', label: 'All reasons' },
      ...reasons.map((r) => ({
        value: r,
        label: r.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      })),
    ];
  }, [items]);

  const addManual = async () => {
    if (!email.trim()) {
      toast.error('Email required', 'Enter an address to suppress.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/settings/email-suppressions', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed');
      setEmail('');
      toast.success('Suppressed', `${email.trim()} will not receive outbound mail.`);
      await load();
    } catch (e) {
      toast.error('Suppress failed', e instanceof Error ? e.message : 'Could not suppress address');
    } finally {
      setSaving(false);
    }
  };

  const lift = async () => {
    if (!liftId) return;
    setLifting(true);
    try {
      const res = await fetch(`/api/settings/email-suppressions?id=${encodeURIComponent(liftId)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed');
      setItems((prev) => prev.filter((r) => r.id !== liftId));
      setTotal((n) => Math.max(0, n - 1));
      toast.success('Suppression lifted', 'This address can receive mail again.');
    } catch (e) {
      toast.error('Lift failed', e instanceof Error ? e.message : 'Could not lift suppression');
    } finally {
      setLifting(false);
      setLiftId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-stone-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">Loading…</span>
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <div className="p-4 bg-red-50 rounded-2xl border border-red-100">
          <Shield className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-lg font-bold text-stone-900">Access restricted</h2>
        <p className="text-stone-500 text-sm max-w-sm">
          Email deliverability requires organisation admin permission.
        </p>
      </div>
    );
  }

  return (
    <PageShell>
      <PageTour steps={TOUR_STEPS} storageKey="ats-email-deliverability-tour-seen-v1" buttonLabel="Deliverability guide" />

      <div data-tour="ed-header">
        <PageHeader
          icon={MailWarning}
          title="Email deliverability"
          subtitle="Bounced and complained addresses are suppressed automatically. Outbound mail skips suppressed recipients."
        />
      </div>

      <div data-tour="ed-stats" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Suppressed', value: total, icon: Ban, color: 'text-stone-700 bg-stone-100 border-stone-200' },
          { label: 'Bounces', value: stats.bounce, icon: AlertTriangle, color: 'text-amber-700 bg-amber-50 border-amber-100' },
          { label: 'Complaints', value: stats.complaint, icon: MailWarning, color: 'text-red-700 bg-red-50 border-red-100' },
          { label: 'Manual', value: stats.manual, icon: Mail, color: 'text-brand-700 bg-brand-50 border-brand-100' },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center gap-3 shadow-[var(--shadow-card)]"
          >
            <div className={`p-2.5 rounded-xl border ${s.color}`}>
              <s.icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 tabular-nums">{s.value}</p>
              <p className="text-xs text-stone-500 font-medium">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div data-tour="ed-manual" className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-bold text-stone-900 mb-1">Manually suppress an address</h2>
        <p className="text-xs text-stone-500 mb-3">Use for known bad addresses before they hurt sender reputation.</p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="input-ats flex-1"
            placeholder="user@example.com"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void addManual();
            }}
          />
          <button
            type="button"
            onClick={() => void addManual()}
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 text-white px-4 py-2.5 text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Suppress
          </button>
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      <div data-tour="ed-table" className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-[var(--shadow-card)] min-h-[280px]">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search email, reason, or source…"
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium"
            />
          </div>
          <div className="w-full lg:w-48">
            <PremiumSelect
              value={reasonFilter}
              onChange={setReasonFilter}
              options={reasonOptions}
              placeholder="All reasons"
            />
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="w-11 h-11 rounded-xl border-2 border-stone-200 hover:border-brand-300 hover:bg-brand-50/50 text-stone-600 flex items-center justify-center"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="hidden md:block overflow-x-auto p-3 sm:p-4">
          <table className="w-full border-collapse" style={{ minWidth: '760px' }}>
            <thead>
              <tr>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-brand-600" />
                    Email
                  </span>
                </th>
                <th className={thClass}>Reason</th>
                <th className={thClass}>Source</th>
                <th className={thClass}>Suppressed</th>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <MoreVertical className="w-3.5 h-3.5 text-brand-600" />
                    Actions
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 5 }).map((__, j) => (
                      <td key={j} className={tdClass}>
                        <div className="h-10 rounded-lg bg-stone-50 animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className={`${tdClass} !border-0`}>
                    <EmptyState
                      icon={items.length === 0 ? CheckCircle2 : Search}
                      message={
                        items.length === 0
                          ? 'Suppression list is clear'
                          : 'No matching addresses'
                      }
                      subMessage={
                        items.length === 0
                          ? 'Hard bounces and complaints from your mail provider appear here automatically. You can also suppress addresses manually above.'
                          : 'Try adjusting your search or reason filter.'
                      }
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-stone-50/80 transition-colors">
                    <td className={tdClass}>
                      <p className="font-semibold text-stone-900 truncate">{row.email}</p>
                    </td>
                    <td className={tdClass}>
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold border capitalize ${
                          REASON_STYLE[row.reason] || 'bg-stone-100 text-stone-600 border-stone-200'
                        }`}
                      >
                        {row.reason.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className={`${tdClass} text-xs text-stone-500 capitalize`}>{row.source}</td>
                    <td className={`${tdClass} text-xs text-stone-500 whitespace-nowrap`}>
                      {new Date(row.suppressedAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className={tdClass}>
                      <button
                        type="button"
                        onClick={() => setLiftId(row.id)}
                        className="w-9 h-9 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition-all hover:scale-105"
                        title="Lift suppression"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="md:hidden p-4 space-y-3">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-stone-50 animate-pulse border border-stone-100" />
            ))
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={items.length === 0 ? CheckCircle2 : Search}
              message={
                items.length === 0 ? 'Suppression list is clear' : 'No matching addresses'
              }
              subMessage={
                items.length === 0
                  ? 'Bounces and complaints from your mail provider appear here automatically.'
                  : 'Try adjusting your search or reason filter.'
              }
            />
          ) : (
            filtered.map((row) => (
              <div key={row.id} className="rounded-xl border border-stone-200 p-4 flex items-start justify-between gap-3 bg-white">
                <div className="min-w-0">
                  <p className="font-semibold text-stone-900 truncate">{row.email}</p>
                  <p className="text-xs text-stone-500 mt-1 capitalize">
                    {row.reason.replace(/_/g, ' ')} · {row.source} ·{' '}
                    {new Date(row.suppressedAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLiftId(row.id)}
                  className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center flex-shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {!loading && filtered.length > 0 && (
          <div className="px-4 sm:px-6 py-3 border-t border-stone-100 bg-stone-50/50 text-xs text-stone-500">
            Showing {filtered.length} of {total} suppressed address{total === 1 ? '' : 'es'}
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!liftId}
        title="Lift this suppression?"
        description="This address will be able to receive outbound email again. Only lift if the bounce or complaint was resolved."
        confirmLabel="Lift suppression"
        cancelLabel="Cancel"
        variant="warning"
        loading={lifting}
        onClose={() => setLiftId(null)}
        onConfirm={() => {
          void lift();
        }}
      />
    </PageShell>
  );
}
