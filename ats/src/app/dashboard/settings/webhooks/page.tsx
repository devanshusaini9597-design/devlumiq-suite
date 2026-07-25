'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, Webhook } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';

type Hook = {
  id: string;
  name: string;
  url: string;
  events: unknown;
  isActive: boolean;
  secret: string;
};

const EVENT_OPTIONS = [
  'candidate.created',
  'candidate.updated',
  'job.published',
  'application.stage_changed',
  '*',
];

export default function WebhooksSettingsPage() {
  const [hooks, setHooks] = useState<Hook[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [events, setEvents] = useState<string[]>(['candidate.updated']);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/webhooks', { credentials: 'include' });
    if (res.ok) setHooks(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleEvent = (ev: string) => {
    setEvents((prev) => (prev.includes(ev) ? prev.filter((e) => e !== ev) : [...prev, ev]));
  };

  const create = async () => {
    if (!name.trim() || !url.trim() || !secret.trim()) {
      setError('Name, URL, and secret are required');
      return;
    }
    setSaving(true);
    setError('');
    const res = await fetch('/api/webhooks', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, url, secret, events }),
    });
    setSaving(false);
    if (!res.ok) {
      setError('Failed to create webhook');
      return;
    }
    setName('');
    setUrl('');
    setSecret('');
    await load();
  };

  const remove = async (id: string) => {
    await fetch(`/api/webhooks?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    await load();
  };

  return (
    <PageShell>
      <PageHeader
        icon={Webhook}
        title="Outbound webhooks"
        subtitle="Receive signed POSTs when recruiting events occur. Verify X-DevLumiq-Signature (sha256 HMAC of the raw body)."
      />

      <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 space-y-3 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold text-stone-800">Add endpoint</h2>
        <input
          className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
          placeholder="https://example.com/hooks/ats"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <input
          className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-mono outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
          placeholder="Signing secret"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {EVENT_OPTIONS.map((ev) => (
            <button
              key={ev}
              type="button"
              onClick={() => toggleEvent(ev)}
              className={`text-xs px-2.5 py-1.5 rounded-xl border font-semibold ${
                events.includes(ev)
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300'
              }`}
            >
              {ev}
            </button>
          ))}
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="button"
          onClick={create}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 text-white px-4 py-2.5 text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Create webhook
        </button>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
          </div>
        ) : hooks.length === 0 ? (
          <p className="p-6 text-sm text-stone-500 text-center">No webhooks configured.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {hooks.map((h) => (
              <li key={h.id} className="px-4 py-3 flex items-start justify-between gap-3 text-sm">
                <div>
                  <div className="font-semibold text-stone-900">{h.name}</div>
                  <div className="text-xs text-stone-500 break-all">{h.url}</div>
                  <div className="text-xs text-stone-400 mt-1">
                    {Array.isArray(h.events) ? h.events.join(', ') : String(h.events)}
                    {h.isActive ? '' : ' · inactive'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => remove(h.id)}
                  className="p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50"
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
