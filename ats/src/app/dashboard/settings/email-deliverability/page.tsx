'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, MailWarning, Plus, Trash2 } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';

type Suppression = {
  id: string;
  email: string;
  reason: string;
  source: string;
  suppressedAt: string;
};

export default function EmailDeliverabilityPage() {
  const [items, setItems] = useState<Suppression[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/email-suppressions', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to load');
      const data = await res.json();
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch {
      setError('Could not load suppressions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addManual = async () => {
    if (!email.trim()) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/settings/email-suppressions', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!res.ok) throw new Error('Failed');
      setEmail('');
      await load();
    } catch {
      setError('Failed to suppress address');
    } finally {
      setSaving(false);
    }
  };

  const lift = async (id: string) => {
    const res = await fetch(`/api/settings/email-suppressions?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) await load();
  };

  return (
    <PageShell>
      <PageHeader
        icon={MailWarning}
        title="Email deliverability"
        subtitle="Bounced and complained addresses are suppressed automatically. Outbound mail skips suppressed recipients."
      />

      <div className="rounded-xl border border-stone-200 bg-white p-4 flex flex-wrap gap-2 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="text-xs font-medium text-stone-600">Manually suppress</label>
          <input
            className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm"
            placeholder="user@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <button
          type="button"
          onClick={addManual}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 text-white px-3 py-2 text-sm font-medium disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Suppress
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-stone-100 text-sm text-stone-500">
          {total} suppressed address{total === 1 ? '' : 'es'}
        </div>
        {loading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-stone-400" />
          </div>
        ) : items.length === 0 ? (
          <p className="p-6 text-sm text-stone-500">No suppressions yet.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {items.map((row) => (
              <li key={row.id} className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                <div>
                  <div className="font-medium text-stone-900">{row.email}</div>
                  <div className="text-xs text-stone-500">
                    {row.reason} · {row.source} · {new Date(row.suppressedAt).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => lift(row.id)}
                  className="text-stone-500 hover:text-red-600 p-1.5"
                  title="Lift suppression"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageShell>
  );
}
