'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Loader2,
  Plus,
  Trash2,
  Webhook,
  Search,
  RefreshCw,
  Shield,
  Copy,
  Power,
  X,
  Link2,
  Activity,
  Eye,
  EyeOff,
  MoreVertical,
  CheckCircle2,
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
    title: 'Outbound webhooks',
    body: 'Register HTTPS endpoints to receive signed event payloads whenever candidates, jobs, or applications change.',
    target: '[data-tour="wh-header"]',
  },
  {
    id: 'stats',
    title: 'Endpoint health',
    body: 'Endpoint count, active connections, and delivery volume update as webhooks are created, paused, or invoked.',
    target: '[data-tour="wh-stats"]',
  },
  {
    id: 'table',
    title: 'Endpoint directory',
    body: 'Search and filter endpoints, copy URLs, pause or activate delivery, and remove integrations you no longer need.',
    target: '[data-tour="wh-table"]',
  },
];

type Hook = {
  id: string;
  name: string;
  url: string;
  events: string[];
  isActive: boolean;
  secretMasked: string;
  hasSecret: boolean;
  secretOnce?: string;
  retryCount: number;
  timeout: number;
  deliveryCount: number;
  createdAt: string;
  updatedAt: string;
};

const EVENT_OPTIONS = [
  { value: 'candidate.created', label: 'Candidate created' },
  { value: 'candidate.updated', label: 'Candidate updated' },
  { value: 'job.published', label: 'Job published' },
  { value: 'application.stage_changed', label: 'Stage changed' },
  { value: '*', label: 'All events (*)' },
];

const thClass =
  'text-left py-3 px-3 text-xs font-bold text-stone-600 uppercase tracking-wider border border-stone-200 bg-stone-50 whitespace-nowrap';
const tdClass = 'py-3 px-3 text-sm border border-stone-200 align-middle';

function CreateModal({
  open,
  onClose,
  onCreated,
  signatureHeader,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (h: Hook) => void;
  signatureHeader: string;
}) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [events, setEvents] = useState<string[]>(['candidate.updated']);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setName('');
      setUrl('');
      setSecret('');
      setEvents(['candidate.updated']);
      setError('');
      setCreatedSecret(null);
      setShowSecret(false);
    }
  }, [open]);

  const toggleEvent = (ev: string) => {
    setEvents((prev) => {
      if (ev === '*') return prev.includes('*') ? [] : ['*'];
      const next = prev.filter((e) => e !== '*');
      return next.includes(ev) ? next.filter((e) => e !== ev) : [...next, ev];
    });
  };

  const submit = async () => {
    setError('');
    if (!name.trim()) return setError('Name is required');
    if (!url.trim()) return setError('URL is required');
    if (events.length === 0) return setError('Select at least one event');
    setSaving(true);
    try {
      const res = await fetch('/api/webhooks', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          url: url.trim(),
          secret: secret.trim() || undefined,
          events,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Failed to create webhook');
        return;
      }
      const hook = data.webhook as Hook;
      if (hook.secretOnce) setCreatedSecret(hook.secretOnce);
      toast.success('Webhook created', `${hook.name} is ready to receive events.`);
      onCreated(hook);
      if (!hook.secretOnce) onClose();
    } catch {
      setError('Network error, please try again');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 16 }}
        className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-stone-100 flex flex-col max-h-[92vh] sm:max-h-[min(88vh,640px)]"
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-stone-100 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-brand-50 rounded-xl border border-brand-100 flex-shrink-0">
              <Webhook className="w-4 h-4 text-brand-600" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-stone-900 truncate">Add webhook endpoint</h2>
              <p className="text-[11px] text-stone-500">Signed POSTs with HMAC-SHA256</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-stone-100 flex-shrink-0" aria-label="Close">
            <X className="w-4 h-4 text-stone-500" />
          </button>
        </div>

        {createdSecret ? (
          <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Endpoint created. Copy the signing secret now — it won&apos;t be shown again in full.
            </div>
            <div className="relative">
              <code className="block w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-xs font-mono break-all pr-12">
                {createdSecret}
              </code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(createdSecret);
                  toast.success('Copied', 'Signing secret copied to clipboard');
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-stone-500 hover:bg-white"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 min-h-0">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</div>
              )}
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">Name</label>
                <input className="input-ats" placeholder="Zapier production" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">Endpoint URL</label>
                <input
                  className="input-ats"
                  placeholder="https://example.com/hooks/ats"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                  Signing secret <span className="font-normal text-stone-400">(optional)</span>
                </label>
                <div className="relative">
                  <input
                    className="input-ats input-icon-right font-mono text-sm"
                    type={showSecret ? 'text' : 'password'}
                    placeholder="Auto-generate if blank"
                    value={secret}
                    onChange={(e) => setSecret(e.target.value)}
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-600 rounded-lg"
                    aria-label={showSecret ? 'Hide secret' : 'Show secret'}
                  >
                    {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1.5">Events</label>
                <div className="flex flex-wrap gap-2">
                  {EVENT_OPTIONS.map((ev) => (
                    <button
                      key={ev.value}
                      type="button"
                      onClick={() => toggleEvent(ev.value)}
                      className={`text-xs px-2.5 py-1.5 rounded-xl border font-semibold transition-colors ${
                        events.includes(ev.value)
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300'
                      }`}
                    >
                      {ev.label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed bg-stone-50 border border-stone-100 rounded-xl px-3.5 py-2.5">
                Verify deliveries with header{' '}
                <code className="font-mono text-[11px]">{signatureHeader}</code> or{' '}
                <code className="font-mono text-[11px]">X-Webhook-Signature</code> (sha256 HMAC of
                the raw body).
              </p>
            </div>
            <div className="flex gap-3 px-5 sm:px-6 py-4 border-t border-stone-100 bg-stone-50/80 flex-shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 hover:bg-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void submit()}
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-60 hover:bg-brand-700"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Create webhook
              </button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}

export default function WebhooksSettingsPage() {
  const { hasPermission, loading: authLoading } = useAuth();
  const canManage = hasPermission('MANAGE_INTEGRATIONS');
  const toast = useToast();

  const [hooks, setHooks] = useState<Hook[]>([]);
  const [total, setTotal] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [signatureHeader, setSignatureHeader] = useState('X-Webhook-Signature');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      const res = await fetch(`/api/webhooks?${params}`, { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setHooks([]);
        setLoadError(data.error || 'Unable to load webhooks.');
        return;
      }
      // Back-compat if API still returns a bare array
      if (Array.isArray(data)) {
        setHooks(data);
        setTotal(data.length);
        setActiveCount(data.filter((h: Hook) => h.isActive).length);
      } else {
        setHooks(data.webhooks ?? []);
        setTotal(data.total ?? 0);
        setActiveCount(data.active ?? 0);
        if (typeof data.signatureHeader === 'string' && data.signatureHeader) {
          setSignatureHeader(data.signatureHeader);
        }
      }
    } catch {
      setHooks([]);
      setLoadError('Network error while loading webhooks.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    const id = window.setTimeout(() => void load(), search ? 280 : 0);
    return () => window.clearTimeout(id);
  }, [load, canManage, search]);

  const deleteHook = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/webhooks?id=${encodeURIComponent(deleteId)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error('Delete failed', data.error || 'Could not delete webhook.');
        return;
      }
      setHooks((prev) => prev.filter((h) => h.id !== deleteId));
      setTotal((n) => Math.max(0, n - 1));
      toast.success('Webhook deleted');
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

  const toggleActive = async (h: Hook) => {
    setTogglingId(h.id);
    try {
      const res = await fetch('/api/webhooks', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: h.id, isActive: !h.isActive }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error('Update failed', data.error || 'Could not update webhook.');
        return;
      }
      const updated = data.webhook as Hook;
      setHooks((prev) => prev.map((x) => (x.id === h.id ? { ...x, ...updated } : x)));
      setActiveCount((n) => (updated.isActive ? n + 1 : Math.max(0, n - 1)));
      toast.success(updated.isActive ? 'Webhook activated' : 'Webhook paused');
    } finally {
      setTogglingId(null);
    }
  };

  const statusOptions = useMemo(
    () => [
      { value: 'ALL', label: 'All statuses' },
      { value: 'ACTIVE', label: 'Active', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
      { value: 'INACTIVE', label: 'Inactive', icon: <Power className="w-3.5 h-3.5" /> },
    ],
    [],
  );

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
          Webhooks require organisation admin permission. Contact your owner if you need access.
        </p>
      </div>
    );
  }

  return (
    <PageShell>
      <PageTour steps={TOUR_STEPS} storageKey="ats-webhooks-tour-seen-v1" buttonLabel="Webhooks guide" />

      <div data-tour="wh-header">
        <PageHeader
          icon={Webhook}
          title="Outbound webhooks"
          subtitle={`Receive signed POSTs when recruiting events occur. Verify ${signatureHeader} or X-Webhook-Signature (sha256 HMAC of the raw body).`}
        >
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold shadow-sm shadow-brand-500/20 hover:bg-brand-700"
          >
            <Plus className="w-4 h-4" />
            Add endpoint
          </button>
        </PageHeader>
      </div>

      <div data-tour="wh-stats" className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          { label: 'Endpoints', value: total, icon: Link2, color: 'text-brand-600 bg-brand-50 border-brand-100' },
          { label: 'Active', value: activeCount, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
          {
            label: 'Deliveries logged',
            value: hooks.reduce((sum, h) => sum + (h.deliveryCount || 0), 0),
            icon: Activity,
            color: 'text-violet-600 bg-violet-50 border-violet-100',
          },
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

      {loadError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{loadError}</div>
      )}

      <div data-tour="wh-table" className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-[var(--shadow-card)] min-h-[280px]">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, URL, or event…"
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium"
            />
          </div>
          <div className="w-full lg:w-44">
            <PremiumSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusOptions}
              placeholder="All statuses"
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
          <table className="w-full border-collapse" style={{ minWidth: '880px' }}>
            <thead>
              <tr>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <Webhook className="w-3.5 h-3.5 text-brand-600" />
                    Endpoint
                  </span>
                </th>
                <th className={thClass}>Events</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Secret</th>
                <th className={thClass}>Deliveries</th>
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
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className={tdClass}>
                        <div className="h-10 rounded-lg bg-stone-50 animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : hooks.length === 0 ? (
                <tr>
                  <td colSpan={6} className={`${tdClass} !border-0`}>
                    <EmptyState
                      icon={Webhook}
                      message={
                        search.trim() || statusFilter !== 'ALL'
                          ? 'No matching endpoints'
                          : 'No outbound webhooks yet'
                      }
                      subMessage={
                        search.trim() || statusFilter !== 'ALL'
                          ? 'Try a different name, URL, event, or status filter.'
                          : 'Register an HTTPS endpoint to receive signed POSTs when candidates, jobs, or applications change.'
                      }
                      action={
                        !(search.trim() || statusFilter !== 'ALL') ? (
                          <button
                            type="button"
                            onClick={() => setShowCreate(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold shadow-sm hover:bg-brand-700"
                          >
                            <Plus className="w-4 h-4" />
                            Add endpoint
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                hooks.map((h) => (
                  <tr key={h.id} className="hover:bg-stone-50/80 transition-colors">
                    <td className={tdClass}>
                      <div className="min-w-0">
                        <p className="font-semibold text-stone-900 truncate">{h.name}</p>
                        <p className="text-xs text-stone-400 font-mono truncate max-w-[280px]">{h.url}</p>
                      </div>
                    </td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-1 max-w-[220px]">
                        {(h.events || []).slice(0, 3).map((ev) => (
                          <span
                            key={ev}
                            className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-stone-100 text-stone-600 border border-stone-200"
                          >
                            {ev}
                          </span>
                        ))}
                        {(h.events || []).length > 3 && (
                          <span className="text-[10px] text-stone-400">+{h.events.length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td className={tdClass}>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                          h.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            : 'bg-stone-100 text-stone-500 border-stone-200'
                        }`}
                      >
                        {h.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className={`${tdClass} font-mono text-xs text-stone-500`}>{h.secretMasked || '—'}</td>
                    <td className={`${tdClass} tabular-nums text-stone-700`}>{h.deliveryCount ?? 0}</td>
                    <td className={tdClass}>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void toggleActive(h)}
                          disabled={togglingId === h.id}
                          className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:scale-105 disabled:opacity-40 ${
                            h.isActive
                              ? 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                          }`}
                          title={h.isActive ? 'Pause' : 'Activate'}
                        >
                          {togglingId === h.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Power className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(h.url);
                            toast.success('Copied', 'Endpoint URL copied');
                          }}
                          className="w-9 h-9 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-600 flex items-center justify-center transition-all hover:scale-105"
                          title="Copy URL"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(h.id)}
                          className="w-9 h-9 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition-all hover:scale-105"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
              <div key={i} className="h-28 rounded-xl bg-stone-50 animate-pulse border border-stone-100" />
            ))
          ) : hooks.length === 0 ? (
            <EmptyState
              icon={Webhook}
              message={
                search.trim() || statusFilter !== 'ALL'
                  ? 'No matching endpoints'
                  : 'No outbound webhooks yet'
              }
              subMessage={
                search.trim() || statusFilter !== 'ALL'
                  ? 'Try a different name, URL, event, or status filter.'
                  : 'Register an HTTPS endpoint to receive signed event notifications.'
              }
              action={
                !(search.trim() || statusFilter !== 'ALL') ? (
                  <button
                    type="button"
                    onClick={() => setShowCreate(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
                  >
                    <Plus className="w-4 h-4" />
                    Add endpoint
                  </button>
                ) : undefined
              }
            />
          ) : (
            hooks.map((h) => (
              <div key={h.id} className="rounded-xl border border-stone-200 p-4 space-y-3 bg-white">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-900 truncate">{h.name}</p>
                    <p className="text-xs text-stone-400 font-mono break-all">{h.url}</p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-lg ${
                      h.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    {h.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-xs text-stone-500">{(h.events || []).join(', ')}</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleActive(h)}
                    className="w-9 h-9 rounded-lg bg-stone-50 text-stone-600 flex items-center justify-center"
                  >
                    <Power className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteId(h.id)}
                    className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {!loading && hooks.length > 0 && (
          <div className="px-4 sm:px-6 py-3 border-t border-stone-100 bg-stone-50/50 text-xs text-stone-500">
            Showing {hooks.length} endpoint{hooks.length === 1 ? '' : 's'}
          </div>
        )}
      </div>

      <AnimatePresence>
        {showCreate && (
          <CreateModal
            open={showCreate}
            onClose={() => setShowCreate(false)}
            signatureHeader={signatureHeader}
            onCreated={(h) => {
              setHooks((prev) => [h, ...prev.filter((x) => x.id !== h.id)]);
              setTotal((n) => n + 1);
              if (h.isActive) setActiveCount((n) => n + 1);
            }}
          />
        )}
      </AnimatePresence>

      <ConfirmModal
        open={!!deleteId}
        title="Delete this webhook?"
        description="Outbound deliveries to this endpoint will stop immediately. This cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        loading={deleting}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          void deleteHook();
        }}
      />
    </PageShell>
  );
}
