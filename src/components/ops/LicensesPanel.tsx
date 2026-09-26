'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  KeyRound, Loader2, Plus, Copy, Check, Ban,
  ShieldCheck, Radio, Building2, CircleOff,
} from 'lucide-react';

interface VendorInstallRow {
  id: string;
  installId: string;
  domain: string;
  operatorEmail: string | null;
  appVersion: string | null;
  tenantCount: number;
  lastSeenAt: string;
}

interface VendorLicenseRow {
  id: string;
  keyPrefix: string;
  label: string;
  clientName: string | null;
  clientEmail: string | null;
  status: string;
  maxInstalls: number;
  notes: string | null;
  createdAt: string;
  revokedAt: string | null;
  installs: VendorInstallRow[];
}

interface LicenseSummary {
  active: number;
  revoked: number;
  installs: number;
  online24h: number;
}

function pretty(value: string) {
  return value.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function LicensesPanel({ onFlash }: { onFlash: (msg: string) => void }) {
  const [loading, setLoading] = useState(true);
  const [vendorMode, setVendorMode] = useState(false);
  const [licenses, setLicenses] = useState<VendorLicenseRow[]>([]);
  const [summary, setSummary] = useState<LicenseSummary | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [form, setForm] = useState({
    label: '',
    clientName: '',
    clientEmail: '',
    maxInstalls: '1',
    notes: '',
  });
  const [issuedKey, setIssuedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/platform/super-admin/licenses');
      if (!res.ok) return;
      const data = await res.json();
      setVendorMode(!!data.vendorMode);
      setLicenses(data.licenses || []);
      setSummary(data.summary || null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/platform/super-admin/licenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: form.label,
          clientName: form.clientName || undefined,
          clientEmail: form.clientEmail || undefined,
          maxInstalls: Number(form.maxInstalls) || 1,
          notes: form.notes || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onFlash(data.error || 'Failed to create license');
        return;
      }
      setIssuedKey(data.key);
      setForm({ label: '', clientName: '', clientEmail: '', maxInstalls: '1', notes: '' });
      onFlash('License created — copy the key now');
      await load();
    } finally {
      setCreating(false);
    }
  };

  const revoke = async (id: string, label: string) => {
    if (!confirm(`Revoke license for "${label}"? Client installs will show as revoked.`)) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/platform/super-admin/licenses/${id}/revoke`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) onFlash(data.error || 'Revoke failed');
      else {
        onFlash('License revoked');
        await load();
      }
    } finally {
      setBusyId('');
    }
  };

  const copyKey = async () => {
    if (!issuedKey) return;
    await navigator.clipboard.writeText(issuedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--ops-fg-subtle)' }} />
      </div>
    );
  }

  if (!vendorMode) {
    return (
      <div className="ops-card ops-card-static p-8 text-center max-w-lg mx-auto">
        <KeyRound className="w-10 h-10 mx-auto mb-4" style={{ color: 'var(--ops-fg-subtle)' }} />
        <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--ops-fg)' }}>Vendor mode is off</h3>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
          Enable PLATFORM_VENDOR_MODE on the sales hub to issue keys. Client installs use PLATFORM_LICENSE_KEY and PLATFORM_VENDOR_HUB_URL.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {summary && (
        <div className="ops-metric-grid">
          {[
            { label: 'Active keys', value: summary.active, icon: ShieldCheck },
            { label: 'Revoked', value: summary.revoked, icon: CircleOff },
            { label: 'Installs', value: summary.installs, icon: Building2 },
            { label: 'Online (24h)', value: summary.online24h, icon: Radio },
          ].map((s) => (
            <div key={s.label} className="ops-card ops-card-static p-4">
              <div className="ops-icon-tile mb-3">
                <s.icon className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
              </div>
              <p className="ops-kpi-value">{s.value}</p>
              <p className="text-xs mt-1.5" style={{ color: 'var(--ops-fg-subtle)' }}>{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {issuedKey && (
        <div className="ops-card ops-card-static p-4" style={{ borderColor: 'var(--ops-accent)' }}>
          <p className="text-sm font-semibold mb-2" style={{ color: 'var(--ops-fg)' }}>
            Copy this key now. It will not be shown again.
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <code className="text-sm font-mono px-3 py-2 rounded-lg flex-1 min-w-0 break-all" style={{ background: 'var(--ops-bg-muted)', color: 'var(--ops-fg)' }}>
              {issuedKey}
            </code>
            <button type="button" onClick={copyKey} className="ops-btn ops-btn-primary">
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button type="button" onClick={() => setIssuedKey(null)} className="ops-btn">Dismiss</button>
          </div>
        </div>
      )}

      <form onSubmit={create} className="ops-card ops-card-static p-5 space-y-3">
        <div className="flex items-center gap-2">
          <div className="ops-icon-tile">
            <Plus className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
          </div>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>Issue a key</h3>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs mb-1 block" style={{ color: 'var(--ops-fg-subtle)' }}>Label</span>
            <input
              required
              value={form.label}
              onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
              placeholder="Client or install name"
              className="ops-field"
            />
          </label>
          <label className="block">
            <span className="text-xs mb-1 block" style={{ color: 'var(--ops-fg-subtle)' }}>Max installs</span>
            <input
              type="number"
              min={1}
              max={50}
              value={form.maxInstalls}
              onChange={(e) => setForm((f) => ({ ...f, maxInstalls: e.target.value }))}
              className="ops-field"
            />
          </label>
          <label className="block">
            <span className="text-xs mb-1 block" style={{ color: 'var(--ops-fg-subtle)' }}>Client name</span>
            <input
              value={form.clientName}
              onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))}
              className="ops-field"
            />
          </label>
          <label className="block">
            <span className="text-xs mb-1 block" style={{ color: 'var(--ops-fg-subtle)' }}>Client email</span>
            <input
              type="email"
              value={form.clientEmail}
              onChange={(e) => setForm((f) => ({ ...f, clientEmail: e.target.value }))}
              className="ops-field"
            />
          </label>
        </div>
        <label className="block">
          <span className="text-xs mb-1 block" style={{ color: 'var(--ops-fg-subtle)' }}>Notes</span>
          <input
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            className="ops-field"
          />
        </label>
        <button type="submit" disabled={creating} className="ops-btn ops-btn-primary">
          {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
          Issue key
        </button>
      </form>

      <div className="ops-card ops-card-static overflow-hidden">
        <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--ops-border)' }}>
          <h3 className="ops-panel-title">Issued keys</h3>
          <p className="ops-panel-sub">Domain, heartbeat, and organization count only.</p>
        </div>
        {licenses.length === 0 ? (
          <p className="text-center py-12 text-sm" style={{ color: 'var(--ops-fg-subtle)' }}>No keys issued yet.</p>
        ) : (
          <div className="ops-h-rail is-plain">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Label</th>
                  <th>Client</th>
                  <th>Status</th>
                  <th>Key</th>
                  <th className="ops-num">Installs</th>
                  <th className="ops-num">Orgs</th>
                  <th>Last seen</th>
                  <th className="ops-num">Action</th>
                </tr>
              </thead>
              <tbody>
                {licenses.flatMap((l) => {
                  const open = expanded === l.id;
                  const lastSeen = l.installs[0]?.lastSeenAt
                    ? new Date(l.installs[0].lastSeenAt).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
                    : 'Never';
                  const tenants = l.installs.reduce((s, i) => s + i.tenantCount, 0);
                  const rows = [
                    <tr key={l.id} className="ops-table-row" onClick={() => setExpanded(open ? null : l.id)}>
                      <td>
                        <p className="ops-dir-name">{l.label}</p>
                      </td>
                      <td>
                        <p className="ops-dir-name">{l.clientName || '—'}</p>
                        {l.clientEmail && <p className="ops-dir-email">{l.clientEmail}</p>}
                      </td>
                      <td>{pretty(l.status)}</td>
                      <td className="font-mono text-xs">{l.keyPrefix}…</td>
                      <td className="ops-num">{l.installs.length}/{l.maxInstalls}</td>
                      <td className="ops-num">{tenants}</td>
                      <td>{lastSeen}</td>
                      <td className="ops-num" onClick={(e) => e.stopPropagation()}>
                        {l.status === 'ACTIVE' && (
                          <button
                            type="button"
                            disabled={busyId === l.id}
                            onClick={() => revoke(l.id, l.label)}
                            className="ops-btn"
                          >
                            {busyId === l.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Ban className="w-3 h-3" />}
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>,
                  ];
                  if (open) {
                    rows.push(
                      <tr key={`${l.id}-detail`}>
                        <td colSpan={8} style={{ background: 'var(--ops-bg-muted)', padding: 0 }}>
                          {l.installs.length === 0 ? (
                            <p className="px-4 py-3 text-sm" style={{ color: 'var(--ops-fg-subtle)' }}>
                              No heartbeats yet.
                            </p>
                          ) : (
                            <table className="ops-table">
                              <thead>
                                <tr>
                                  <th>Domain</th>
                                  <th>Operator</th>
                                  <th className="ops-num">Orgs</th>
                                  <th>Version</th>
                                  <th>Seen</th>
                                </tr>
                              </thead>
                              <tbody>
                                {l.installs.map((i) => (
                                  <tr key={i.id}>
                                    <td>{i.domain}</td>
                                    <td>{i.operatorEmail || '—'}</td>
                                    <td className="ops-num">{i.tenantCount}</td>
                                    <td>{i.appVersion || '—'}</td>
                                    <td>{new Date(i.lastSeenAt).toLocaleString()}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </td>
                      </tr>,
                    );
                  }
                  return rows;
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
