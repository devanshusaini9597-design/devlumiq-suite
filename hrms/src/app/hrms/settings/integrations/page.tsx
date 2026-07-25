'use client';

import { useCallback, useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Link2, CheckCircle2, Loader2, ExternalLink, Unplug, KeyRound,
  MessageSquare, BookOpen, Wallet, ArrowLeft,
} from 'lucide-react';
import { toastError, toastSuccess } from '@/lib/hrms-api';

type IntegrationRow = {
  provider: string;
  enabled: boolean;
  hasToken: boolean;
  webhookUrl: string | null;
  updatedAt: string;
};

const OAUTH_CARDS = [
  { id: 'slack', name: 'Slack', description: 'HR notifications', icon: MessageSquare },
  { id: 'quickbooks', name: 'QuickBooks Online', description: 'Payroll journals', icon: BookOpen },
  { id: 'xero', name: 'Xero', description: 'Payroll journals', icon: BookOpen },
] as const;

const KEY_CARDS = [
  {
    id: 'teams',
    name: 'Microsoft Teams',
    fields: [{ key: 'webhookUrl', label: 'Webhook URL' }],
    region: 'Global',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    fields: [
      { key: 'accessToken', label: 'Access token' },
      { key: 'phoneNumberId', label: 'Phone number ID', meta: true },
    ],
    region: 'Global',
  },
  {
    id: 'razorpayx',
    name: 'RazorpayX (India live)',
    fields: [
      { key: 'accessToken', label: 'Key ID' },
      { key: 'keySecret', label: 'Key secret', meta: true },
      { key: 'accountNumber', label: 'Account number', meta: true },
    ],
    region: 'India',
  },
  {
    id: 'cashfree',
    name: 'Cashfree Payouts (India live)',
    fields: [
      { key: 'accessToken', label: 'Client secret' },
      { key: 'clientId', label: 'Client ID', meta: true },
      { key: 'env', label: 'env (sandbox|prod)', meta: true },
    ],
    region: 'India',
  },
  {
    id: 'zoho_books',
    name: 'Zoho Books',
    fields: [
      { key: 'accessToken', label: 'OAuth access token' },
      { key: 'organizationId', label: 'Zoho org ID', meta: true },
      { key: 'expenseAccountId', label: 'Expense account ID', meta: true },
      { key: 'liabilityAccountId', label: 'Liability account ID', meta: true },
      { key: 'bankAccountId', label: 'Bank account ID', meta: true },
    ],
    region: 'Global',
  },
  {
    id: 'tally',
    name: 'Tally (XML export)',
    fields: [
      { key: 'enabledFlag', label: 'Type enable to activate' },
      { key: 'expenseLedger', label: 'Expense ledger name', meta: true },
      { key: 'liabilityLedger', label: 'Liability ledger name', meta: true },
      { key: 'bankLedger', label: 'Bank ledger name', meta: true },
    ],
    region: 'India',
  },
  {
    id: 'nacha',
    name: 'NACHA (US ACH file)',
    fields: [{ key: 'enabledFlag', label: 'Type enable to activate file export' }],
    region: 'United States',
  },
  {
    id: 'sepa',
    name: 'SEPA (EU XML file)',
    fields: [
      { key: 'enabledFlag', label: 'Type enable to activate' },
      { key: 'debtorIban', label: 'Debtor IBAN (required)', meta: true },
    ],
    region: 'EU / Eurozone',
  },
] as const;

function Inner() {
  const searchParams = useSearchParams();
  const [rows, setRows] = useState<IntegrationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [forms, setForms] = useState<Record<string, Record<string, string>>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/integrations');
      if (!res.ok) throw new Error('load failed');
      const data = await res.json();
      setRows(data.integrations || []);
    } catch {
      toastError('Could not load integrations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (searchParams.get('connected')) {
      toastSuccess(`${searchParams.get('connected')} connected`);
    }
    if (searchParams.get('error')) {
      toastError(decodeURIComponent(searchParams.get('error') || 'OAuth failed'));
    }
  }, [searchParams]);

  async function disconnect(provider: string) {
    setBusy(provider);
    try {
      const res = await fetch(`/api/integrations/oauth/${provider}/disconnect`, { method: 'POST' });
      if (!res.ok) throw new Error('fail');
      toastSuccess('Disconnected');
      await load();
    } catch {
      toastError('Disconnect failed');
    } finally {
      setBusy(null);
    }
  }

  async function saveKey(provider: string, fields: readonly { key: string; meta?: boolean }[]) {
    setBusy(provider);
    const form = forms[provider] || {};
    const metadata: Record<string, string> = {};
    const body: Record<string, unknown> = { provider, enabled: true };
    for (const f of fields) {
      const val = form[f.key]?.trim();
      if (!val) continue;
      if (f.key === 'enabledFlag') continue;
      if (f.meta) metadata[f.key] = val;
      else if (f.key === 'webhookUrl') body.webhookUrl = val;
      else if (f.key === 'accessToken') body.accessToken = val;
    }
    if (provider === 'nacha' || provider === 'sepa') {
      body.enabled = form.enabledFlag?.toLowerCase() === 'enable';
      body.accessToken = body.accessToken || 'file-export';
    }
    if (Object.keys(metadata).length) body.metadata = metadata;
    try {
      const res = await fetch('/api/settings/integrations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'fail');
      toastSuccess('Saved');
      await load();
    } catch (e) {
      toastError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
      <div>
        <Link href="/hrms/settings" className="inline-flex items-center gap-1 text-sm text-stone-500 mb-3">
          <ArrowLeft className="w-4 h-4" /> Settings
        </Link>
        <h1 className="text-2xl font-bold text-stone-900 flex items-center gap-2">
          <Link2 className="w-6 h-6 text-brand-600" /> Integrations
        </h1>
        <p className="text-sm text-stone-500 mt-1">
          Connect Slack, accounting, and payout rails. OAuth apps are configured by your host in env;
          you only click Connect or paste tenant credentials.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16 text-stone-500">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2">
            {OAUTH_CARDS.map((card) => {
              const st = rows.find((r) => r.provider === card.id);
              const connected = !!(st?.enabled && st.hasToken);
              const Icon = card.icon;
              return (
                <div key={card.id} className="rounded-2xl border border-stone-200 bg-white p-5">
                  <div className="flex gap-3 mb-3">
                    <div className="p-2 rounded-xl bg-stone-100">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold">{card.name}</h3>
                      <p className="text-xs text-stone-500">{card.description}</p>
                      {connected && (
                        <span className="text-xs font-semibold text-emerald-700">Connected</span>
                      )}
                    </div>
                  </div>
                  {connected ? (
                    <button
                      type="button"
                      onClick={() => void disconnect(card.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-sm font-semibold"
                    >
                      <Unplug className="w-4 h-4" /> Disconnect
                    </button>
                  ) : (
                    <a
                      href={`/api/integrations/oauth/${card.id}/start`}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
                    >
                      <ExternalLink className="w-4 h-4" /> Connect
                    </a>
                  )}
                </div>
              );
            })}
          </section>

          <section className="space-y-3">
            {KEY_CARDS.map((card) => (
              <div key={card.id} className="rounded-2xl border border-stone-200 bg-white p-5">
                <h3 className="font-bold flex items-center gap-2 mb-3 flex-wrap">
                  <Wallet className="w-4 h-4" /> {card.name}
                  <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                    {card.region}
                  </span>
                  {rows.find((r) => r.provider === card.id && r.enabled) && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  )}
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {card.fields.map((f) => (
                    <label key={f.key} className="text-xs font-semibold text-stone-600">
                      {f.label}
                      <input
                        className="mt-1 w-full px-3 py-2 rounded-xl border text-sm"
                        value={forms[card.id]?.[f.key] || ''}
                        onChange={(e) =>
                          setForms((p) => ({
                            ...p,
                            [card.id]: { ...(p[card.id] || {}), [f.key]: e.target.value },
                          }))
                        }
                      />
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy === card.id}
                  onClick={() => void saveKey(card.id, card.fields)}
                  className="mt-3 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold"
                >
                  {busy === card.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                  Save
                </button>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}

export default function HrmsIntegrationsPage() {
  return (
    <Suspense fallback={<div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>}>
      <Inner />
    </Suspense>
  );
}
