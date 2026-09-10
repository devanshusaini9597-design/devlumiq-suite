'use client';

import { useCallback, useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Link2, CheckCircle2, Loader2, ExternalLink, Unplug, KeyRound,
  MessageSquare, BookOpen, Wallet, ArrowLeft, Shield, ChevronDown,
  Zap, Settings2, Landmark, FileOutput,
  type LucideIcon,
} from 'lucide-react';
import { toastError, toastSuccess } from '@/lib/hrms-api';

type IntegrationRow = {
  provider: string;
  enabled: boolean;
  hasToken: boolean;
  webhookUrl: string | null;
  metadata?: Record<string, unknown> | null;
  updatedAt: string;
};

type OAuthProviderStatus = {
  provider: string;
  configured: boolean;
  callbackPath: string;
};

type SetupField = {
  key: string;
  label: string;
  meta?: boolean;
  secret?: boolean;
  placeholder?: string;
};

type OAuthCard = {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  tag: string;
  mappingFields: readonly SetupField[];
};

type CredentialCard = {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  color: string;
  tag: string;
  fields: readonly SetupField[];
  region: string;
};

function readableQueryError(value: string | null): string {
  if (!value) return 'OAuth failed';
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Only providers with an implemented HRMS consumer are shown here. */
const OAUTH_CARDS: readonly OAuthCard[] = [
  {
    id: 'slack',
    name: 'Slack',
    description: 'Payroll and HR event alerts in a selected channel.',
    icon: MessageSquare,
    accent: 'from-violet-500 to-purple-600',
    tag: 'Chat',
    mappingFields: [] as SetupField[],
  },
  {
    id: 'quickbooks',
    name: 'QuickBooks Online',
    description: 'Push approved payroll journals to QuickBooks.',
    icon: BookOpen,
    accent: 'from-emerald-500 to-teal-600',
    tag: 'Finance',
    mappingFields: [
      { key: 'expenseAccountId', label: 'Salary expense account ID', meta: true },
      { key: 'liabilityAccountId', label: 'Payroll liability account ID', meta: true },
      { key: 'bankAccountId', label: 'Bank account ID', meta: true },
    ] as SetupField[],
  },
  {
    id: 'xero',
    name: 'Xero',
    description: 'Push payroll journals to Xero.',
    icon: BookOpen,
    accent: 'from-cyan-500 to-sky-600',
    tag: 'Finance',
    mappingFields: [
      { key: 'expenseAccountCode', label: 'Salary expense account code', meta: true },
      { key: 'liabilityAccountCode', label: 'Payroll liability account code', meta: true },
      { key: 'bankAccountCode', label: 'Bank account code', meta: true },
    ] as SetupField[],
  },
];

/** API-key, webhook, and export configurations with real HRMS consumers. */
const KEY_CARDS: readonly CredentialCard[] = [
  {
    id: 'teams',
    name: 'Microsoft Teams',
    description: 'Payroll and HR event notifications.',
    icon: MessageSquare,
    color: 'bg-indigo-50 text-indigo-700',
    tag: 'Comms',
    fields: [{ key: 'webhookUrl', label: 'Incoming webhook URL', placeholder: 'https://...' }],
    region: 'Global',
  },
  {
    id: 'razorpayx',
    name: 'RazorpayX (India live)',
    description: 'Live salary disbursement via NEFT.',
    icon: Wallet,
    color: 'bg-blue-50 text-blue-700',
    tag: 'Payout',
    fields: [
      { key: 'accessToken', label: 'Key ID' },
      { key: 'keySecret', label: 'Key secret', meta: true, secret: true },
      { key: 'accountNumber', label: 'Account number', meta: true },
    ],
    region: 'India',
  },
  {
    id: 'cashfree',
    name: 'Cashfree Payouts (India live)',
    description: 'Live salary disbursement via Cashfree.',
    icon: Wallet,
    color: 'bg-emerald-50 text-emerald-700',
    tag: 'Payout',
    fields: [
      { key: 'accessToken', label: 'Client secret', secret: true },
      { key: 'clientId', label: 'Client ID', meta: true },
      { key: 'env', label: 'env (sandbox|prod)', meta: true },
    ],
    region: 'India',
  },
  {
    id: 'zoho_books',
    name: 'Zoho Books',
    description: 'Push approved payroll journals to Zoho.',
    icon: BookOpen,
    color: 'bg-rose-50 text-rose-700',
    tag: 'Finance',
    fields: [
      { key: 'accessToken', label: 'OAuth access token', secret: true },
      { key: 'organizationId', label: 'Zoho org ID', meta: true },
      { key: 'expenseAccountId', label: 'Expense account ID', meta: true },
      { key: 'liabilityAccountId', label: 'Liability account ID', meta: true },
      { key: 'bankAccountId', label: 'Bank account ID', meta: true },
      { key: 'refreshToken', label: 'Refresh token (optional, auto-renew)', meta: true, secret: true },
      { key: 'clientId', label: 'Zoho client ID (for auto-renew)', meta: true },
      { key: 'clientSecret', label: 'Zoho client secret (for auto-renew)', meta: true, secret: true },
    ],
    region: 'Global',
  },
  {
    id: 'tally',
    name: 'Tally (XML export)',
    description: 'Generate payroll journal XML for Tally.',
    icon: FileOutput,
    color: 'bg-amber-50 text-amber-700',
    tag: 'Export',
    fields: [
      { key: 'enabledFlag', label: 'Type enable to activate' },
      { key: 'expenseLedger', label: 'Expense ledger name', meta: true },
      { key: 'liabilityLedger', label: 'Liability ledger name', meta: true },
      { key: 'bankLedger', label: 'Bank ledger name', meta: true },
    ],
    region: 'India',
  },
  {
    id: 'sepa',
    name: 'SEPA (EU XML file)',
    description: 'Generate EU payroll transfer XML.',
    icon: Landmark,
    color: 'bg-sky-50 text-sky-700',
    tag: 'Export',
    fields: [
      { key: 'enabledFlag', label: 'Type enable to activate' },
      { key: 'debtorIban', label: 'Debtor IBAN (required)', meta: true },
    ],
    region: 'EU / Eurozone',
  },
  {
    id: 'nacha',
    name: 'NACHA (US ACH file)',
    description: 'Generate US direct-deposit ACH file.',
    icon: Landmark,
    color: 'bg-cyan-50 text-cyan-700',
    tag: 'Export',
    fields: [{ key: 'enabledFlag', label: 'Type enable to activate' }],
    region: 'United States',
  },
  {
    id: 'scim',
    name: 'SCIM provisioning',
    description: 'Provision users from Okta or Azure AD.',
    icon: Shield,
    color: 'bg-violet-50 text-violet-700',
    tag: 'Identity',
    fields: [{ key: 'accessToken', label: 'SCIM bearer token', secret: true }],
    region: 'Global',
  },
];

function Inner() {
  const searchParams = useSearchParams();
  const [rows, setRows] = useState<IntegrationRow[]>([]);
  const [oauthStatuses, setOauthStatuses] = useState<OAuthProviderStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [forms, setForms] = useState<Record<string, Record<string, string>>>({});
  const [openSetup, setOpenSetup] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/integrations', { credentials: 'include' });
      if (!res.ok) throw new Error('load failed');
      const data = await res.json();
      setRows(data.integrations || []);
      setOauthStatuses(data.oauthProviders || []);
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
      toastSuccess(`${searchParams.get('connected')?.replace(/_/g, ' ')} connected`);
    }
    if (searchParams.get('error')) {
      toastError(readableQueryError(searchParams.get('error')));
    }
    const focus = searchParams.get('provider');
    if (focus && typeof document !== 'undefined') {
      setOpenSetup(focus);
      const el = document.getElementById(`integration-${focus}`);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
      }
    }
  }, [searchParams]);

  async function disconnect(provider: string) {
    setBusy(provider);
    try {
      const res = await fetch(`/api/integrations/oauth/${provider}/disconnect`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('fail');
      toastSuccess('Disconnected');
      await load();
    } catch {
      toastError('Disconnect failed');
    } finally {
      setBusy(null);
    }
  }

  async function saveKey(provider: string, fields: readonly SetupField[]) {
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
    if (provider === 'sepa' || provider === 'tally' || provider === 'nacha') {
      body.enabled = form.enabledFlag?.toLowerCase() === 'enable';
      body.accessToken = body.accessToken || 'file-export';
    }
    if (Object.keys(metadata).length) body.metadata = metadata;
    try {
      const res = await fetch('/api/settings/integrations', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'fail');
      toastSuccess('Saved');
      setForms((p) => ({ ...p, [provider]: {} }));
      setOpenSetup(null);
      await load();
    } catch (e) {
      toastError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setBusy(null);
    }
  }

  const displayedProviders = new Set<string>([
    ...OAUTH_CARDS.map((card) => card.id),
    ...KEY_CARDS.map((card) => card.id),
  ]);
  const connectedCount = rows.filter(
    (row) =>
      displayedProviders.has(row.provider) &&
      row.enabled &&
      (row.hasToken || !!row.webhookUrl),
  ).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <Link
          href="/hrms/settings"
          className="inline-flex items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-800 mb-3"
        >
          <ArrowLeft className="w-4 h-4" /> Settings
        </Link>
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-brand-500/20 flex-shrink-0">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-stone-900">Integrations</h1>
            <p className="text-sm text-stone-500 mt-1">
              Connect communication, accounting, payroll, and identity tools used by HRMS workflows.
            </p>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-brand-200/60 bg-gradient-to-br from-brand-50 via-white to-teal-50/40 p-5 sm:p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-white border border-brand-100 flex items-center justify-center text-brand-700 shadow-sm">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-stone-900">Connect your HR operations stack</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Every connector below is tied to a real HRMS notification, payroll, accounting, export, or provisioning workflow.
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {[
            { value: String(OAUTH_CARDS.length), label: 'OAuth apps' },
            { value: String(KEY_CARDS.length), label: 'Connectors' },
            { value: String(connectedCount), label: 'Connected' },
          ].map((metric) => (
            <div key={metric.label} className="rounded-xl bg-white/80 border border-stone-200/80 px-3 py-2.5 text-center">
              <p className="text-sm font-extrabold text-brand-700">{metric.value}</p>
              <p className="text-[10px] font-medium text-stone-500 uppercase tracking-wide">{metric.label}</p>
            </div>
          ))}
        </div>
      </section>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-stone-500">
          <Loader2 className="w-5 h-5 animate-spin text-brand-600" /> Loading integrations…
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-400">One-click OAuth</h2>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md">
                Live workflows
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {OAUTH_CARDS.map((card) => {
                const st = rows.find((row) => row.provider === card.id);
                const connected = !!(st?.enabled && st.hasToken);
                const hostConfigured =
                  oauthStatuses.find((status) => status.provider === card.id)?.configured ?? false;
                const mappingComplete =
                  card.mappingFields.length === 0 ||
                  card.mappingFields.every((field) => Boolean(st?.metadata?.[field.key]));
                const setupOpen = openSetup === card.id;
                const Icon = card.icon;
                return (
                  <div
                    id={`integration-${card.id}`}
                    key={card.id}
                    className={`group relative overflow-hidden rounded-xl border transition-all p-4 ${
                      connected ? 'border-emerald-200 bg-emerald-50/20' : 'border-stone-200 bg-stone-50/40 hover:bg-white hover:border-brand-200 hover:shadow-md'
                    }`}
                  >
                    <div className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b ${card.accent}`} />
                    <div className="flex items-center gap-3 pl-1">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.accent} flex items-center justify-center text-white shadow-sm flex-shrink-0`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <h3 className="font-bold text-stone-900 text-sm truncate">{card.name}</h3>
                          <span className="text-[9px] font-bold uppercase tracking-wide text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded flex-shrink-0">
                            {card.tag}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5 truncate">{card.description}</p>
                      </div>
                      {connected ? (
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold flex-shrink-0 ${mappingComplete ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {mappingComplete ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Settings2 className="w-3.5 h-3.5" />}
                          {mappingComplete ? 'Ready' : 'Needs mapping'}
                        </span>
                      ) : hostConfigured ? (
                        <a
                          href={`/api/integrations/oauth/${card.id}/start?returnUrl=${encodeURIComponent('/hrms/settings/integrations')}`}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-bold bg-brand-600 text-white hover:bg-brand-700 flex-shrink-0"
                        >
                          Connect <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span
                          title="Your host must configure this provider's OAuth client ID and secret."
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-bold bg-stone-100 text-stone-500 flex-shrink-0"
                        >
                          Host setup required
                        </span>
                      )}
                    </div>

                    {connected && (
                      <div className="pl-1 mt-3 pt-3 border-t border-stone-100">
                        <div className="flex flex-wrap gap-2">
                          {card.mappingFields.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setOpenSetup(setupOpen ? null : card.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 text-xs font-semibold hover:bg-brand-100"
                            >
                              <Settings2 className="w-3.5 h-3.5" /> Account mapping
                              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${setupOpen ? 'rotate-180' : ''}`} />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy === card.id}
                            onClick={() => void disconnect(card.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 text-stone-600 text-xs font-semibold hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                          >
                            {busy === card.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Unplug className="w-3.5 h-3.5" />}
                            Disconnect
                          </button>
                        </div>
                        {setupOpen && card.mappingFields.length > 0 && (
                          <div className="mt-3 grid gap-2">
                            {card.mappingFields.map((field) => (
                              <label key={field.key} className="text-xs font-semibold text-stone-600">
                                {field.label}
                                <input
                                  type="text"
                                  value={forms[card.id]?.[field.key] || ''}
                                  placeholder={
                                    typeof st?.metadata?.[field.key] === 'string'
                                      ? String(st.metadata[field.key])
                                      : 'Required for payroll journal sync'
                                  }
                                  onChange={(event) =>
                                    setForms((current) => ({
                                      ...current,
                                      [card.id]: {
                                        ...(current[card.id] || {}),
                                        [field.key]: event.target.value,
                                      },
                                    }))
                                  }
                                  className="mt-1 w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                                />
                              </label>
                            ))}
                            <button
                              type="button"
                              disabled={busy === card.id}
                              onClick={() => void saveKey(card.id, card.mappingFields)}
                              className="mt-1 inline-flex w-fit items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-900 text-white text-xs font-semibold disabled:opacity-50"
                            >
                              {busy === card.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
                              Save mapping
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-sm">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-4">API keys, webhooks &amp; exports</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {KEY_CARDS.map((card) => {
                const st = rows.find((row) => row.provider === card.id);
                const connected = !!(st?.enabled && (st.hasToken || st.webhookUrl));
                const setupOpen = openSetup === card.id;
                const Icon = card.icon;
                return (
                  <div
                    id={`integration-${card.id}`}
                    key={card.id}
                    className={`rounded-xl border transition-all ${
                      setupOpen ? 'border-brand-200 ring-2 ring-brand-100' : connected ? 'border-emerald-200' : 'border-stone-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenSetup(setupOpen ? null : card.id)}
                      className="w-full flex items-center gap-3 p-3.5 text-left bg-stone-50/40 hover:bg-white rounded-xl transition-colors"
                    >
                      <div className={`w-10 h-10 rounded-xl ${card.color} flex items-center justify-center flex-shrink-0`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <h3 className="font-bold text-stone-900 text-sm truncate">{card.name}</h3>
                          <span className="text-[9px] font-bold uppercase tracking-wide text-stone-400 bg-white border border-stone-100 px-1.5 py-0.5 rounded flex-shrink-0">
                            {card.tag}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5 truncate">{card.description}</p>
                      </div>
                      <span className={`text-[10px] font-bold flex-shrink-0 ${connected ? 'text-emerald-700' : 'text-stone-500'}`}>
                        {connected ? 'Configured' : 'Set up'}
                      </span>
                      <ChevronDown className={`w-4 h-4 text-stone-400 transition-transform ${setupOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {setupOpen && (
                      <div className="p-4 pt-2 border-t border-stone-100">
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                            {card.region}
                          </span>
                          {connected && <span className="text-xs text-emerald-700 font-semibold">Credentials stored securely</span>}
                        </div>
                        <div className="grid gap-2">
                          {card.fields.map((field) => (
                            <label key={field.key} className="text-xs font-semibold text-stone-600">
                              {field.label}
                              <input
                                type={field.secret || /secret|token|password/i.test(field.key) ? 'password' : 'text'}
                                autoComplete="off"
                                placeholder={connected ? '•••••••• (leave blank to keep)' : field.placeholder || ''}
                                value={forms[card.id]?.[field.key] || ''}
                                onChange={(event) =>
                                  setForms((current) => ({
                                    ...current,
                                    [card.id]: {
                                      ...(current[card.id] || {}),
                                      [field.key]: event.target.value,
                                    },
                                  }))
                                }
                                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-stone-200 text-sm font-medium outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                              />
                            </label>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-3">
                          <button
                            type="button"
                            disabled={busy === card.id}
                            onClick={() => void saveKey(card.id, card.fields)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-60"
                          >
                            {busy === card.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                            Save
                          </button>
                          {connected && (
                            <button
                              type="button"
                              disabled={busy === card.id}
                              onClick={() => void disconnect(card.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 text-sm font-semibold hover:bg-red-50 hover:text-red-700"
                            >
                              <Unplug className="w-4 h-4" /> Disconnect
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border border-sky-100 bg-sky-50/60 px-4 py-3">
              <p className="text-xs font-semibold text-sky-900">Built-in regional bank exports</p>
              <p className="text-xs text-sky-700 mt-0.5">
                NACHA, NEFT, BACS, WPS, GIRO, ABA, EFT, PESONet, NIP, and regional bank CSV are generated automatically from company country and employee bank details. They do not require a fake “connection.”
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function HrmsIntegrationsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 flex justify-center">
          <Loader2 className="animate-spin text-brand-500" />
        </div>
      }
    >
      <Inner />
    </Suspense>
  );
}
