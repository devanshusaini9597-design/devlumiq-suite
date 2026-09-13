'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  KeyRound, Loader2, Plus, Copy, Check, ChevronDown, ChevronRight, Ban,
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
      <div className="ops-card p-8 text-center max-w-lg mx-auto">
        <KeyRound className="w-10 h-10 mx-auto mb-4" style={{ color: 'var(--ops-fg-subtle)' }} />
        <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--ops-fg)' }}>Vendor authority is not enabled</h3>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
          Set <code className="ops-badge">PLATFORM_VENDOR_MODE=true</code> on the sales hub to issue and administer client entitlements.
          Client installations should present <code className="ops-badge">PLATFORM_LICENSE_KEY</code> and
          <code className="ops-badge">PLATFORM_VENDOR_HUB_URL</code> instead.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Active entitlements', value: summary.active, icon: ShieldCheck },
            { label: 'Revoked keys', value: summary.revoked, icon: CircleOff },
            { label: 'Client installations', value: summary.installs, icon: Building2 },
            { label: 'Online in 24 hours', value: summary.online24h, icon: Radio },
          ].map((s) => (
            <div key={s.label} className="ops-card p-4">
              <div className="ops-icon-tile mb-3">
                <s.icon className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
              </div>
              <p className="text-2xl font-semibold tabular-nums tracking-tight" style={{ color: 'var(--ops-fg)' }}>{s.value}</p>
              <p className="text-xs mt-1 font-medium" style={{ color: 'var(--ops-fg-subtle)' }}>{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {issuedKey && (
        <div className="ops-card p-4 border" style={{ borderColor: 'var(--ops-accent)', background: 'var(--ops-accent-soft)' }}>
          <p className="text-xs font-semibold mb-2" style={{ color: 'var(--ops-fg)' }}>
            Copy this key now — it will not be shown again
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <code className="text-sm font-mono px-3 py-2 rounded-lg flex-1 min-w-0 break-all" style={{ background: 'var(--ops-bg-elevated)', color: 'var(--ops-fg)' }}>
              {issuedKey}
            </code>
            <button type="button" onClick={copyKey} className="ops-btn ops-btn-primary">
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button type="button" onClick={() => setIssuedKey(null)} className="ops-btn">Dismiss</button>
          </div>
          <p className="text-[11px] mt-2" style={{ color: 'var(--ops-fg-muted)' }}>
            Give the client: PLATFORM_LICENSE_KEY + PLATFORM_VENDOR_HUB_URL=https://{typeof window !== 'undefined' ? window.location.host : 'your-hub'} + PLATFORM_INSTALL_ID from their setup.
          </p>
        </div>
      )}

      <form onSubmit={create} className="ops-card p-5 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <Plus className="w-4 h-4" style={{ color: 'var(--ops-accent)' }} />
          <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>Issue entitlement key</h3>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs mb-1 block" style={{ color: 'var(--ops-fg-muted)' }}>Label *</label>
            <input
              required
              value={form.label}
              onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
              placeholder="Workflow.mk — Gjore Stambol"
              className="ops-input w-full !pl-3"
            />
          </div>
          <div>
            <label className="text-xs mb-1 block" style={{ color: 'var(--ops-fg-muted)' }}>Maximum installations</label>
            <input
              type="number"
              min={1}
              max={50}
              value={form.maxInstalls}
              onChange={(e) => setForm((f) => ({ ...f, maxInstalls: e.target.value }))}
              className="ops-input w-full !pl-3"
            />
          </div>
          <div>
            <label className="text-xs mb-1 block" style={{ color: 'var(--ops-fg-muted)' }}>Client name</label>
            <input
              value={form.clientName}
              onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))}
              className="ops-input w-full !pl-3"
            />
          </div>
          <div>
            <label className="text-xs mb-1 block" style={{ color: 'var(--ops-fg-muted)' }}>Client email</label>
            <input
              type="email"
              value={form.clientEmail}
              onChange={(e) => setForm((f) => ({ ...f, clientEmail: e.target.value }))}
              className="ops-input w-full !pl-3"
            />
          </div>
        </div>
        <div>
          <label className="text-xs mb-1 block" style={{ color: 'var(--ops-fg-muted)' }}>Notes</label>
          <input
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            className="ops-input w-full !pl-3"
          />
        </div>
        <button type="submit" disabled={creating} className="ops-btn ops-btn-primary">
          {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
          Issue license key
        </button>
      </form>

      <div className="ops-card overflow-hidden">
        <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--ops-border)' }}>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>Issued entitlements</h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--ops-fg-subtle)' }}>
            Client installations report domain, heartbeat, and organization count only. End-customer records remain on their deployment.
          </p>
        </div>
        {licenses.length === 0 ? (
          <p className="text-center py-12 text-sm" style={{ color: 'var(--ops-fg-subtle)' }}>No licenses issued yet.</p>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--ops-border)' }}>
            {licenses.map((l) => {
              const open = expanded === l.id;
              const lastSeen = l.installs[0]?.lastSeenAt
                ? new Date(l.installs[0].lastSeenAt).toLocaleString()
                : 'Never';
              const tenants = l.installs.reduce((s, i) => s + i.tenantCount, 0);
              return (
                <div key={l.id} className="border-b" style={{ borderColor: 'var(--ops-border)' }}>
                  <div className="px-5 py-3.5 flex items-center gap-3 flex-wrap">
                    <button type="button" onClick={() => setExpanded(open ? null : l.id)} className="ops-icon-btn">
                      {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-sm" style={{ color: 'var(--ops-fg)' }}>{l.label}</p>
                        <span className={`ops-badge ${l.status === 'ACTIVE' ? 'ops-badge-ok' : 'ops-badge-danger'}`}>{l.status}</span>
                        <span className="ops-badge font-mono">{l.keyPrefix}…</span>
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--ops-fg-subtle)' }}>
                        {l.clientName || l.clientEmail || '—'} · {l.installs.length}/{l.maxInstalls} installs · {tenants} tenants · last {lastSeen}
                      </p>
                    </div>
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
                  </div>
                  {open && (
                    <div className="px-5 pb-4 pl-14 space-y-2">
                      {l.installs.length === 0 ? (
                        <p className="text-xs" style={{ color: 'var(--ops-fg-subtle)' }}>No heartbeats yet — client must set license env and open Command Center.</p>
                      ) : l.installs.map((i) => (
                        <div key={i.id} className="rounded-lg border px-3 py-2 text-xs" style={{ borderColor: 'var(--ops-border)', background: 'var(--ops-bg-muted)' }}>
                          <p className="font-medium" style={{ color: 'var(--ops-fg)' }}>{i.domain}</p>
                          <p style={{ color: 'var(--ops-fg-subtle)' }}>
                            {i.operatorEmail || '—'} · {i.tenantCount} tenants · v{i.appVersion || '?'} · {new Date(i.lastSeenAt).toLocaleString()}
                          </p>
                          <p className="font-mono opacity-60 mt-0.5">install {i.installId.slice(0, 16)}…</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
