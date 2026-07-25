'use client';

import { useCallback, useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Link2, CheckCircle2, Loader2, ExternalLink, Unplug, KeyRound,
  Calendar, MessageSquare, BookOpen, Wallet, Shield, Settings, Copy, Check,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import { useToast } from '@/components/ui/Toast';

type IntegrationRow = {
  provider: string;
  enabled: boolean;
  hasToken: boolean;
  webhookUrl: string | null;
  externalId: string | null;
  metadata: unknown;
  updatedAt: string;
};

type OAuthProviderStatus = {
  provider: string;
  configured: boolean;
  source: 'platform' | 'organization' | null;
  clientId: string | null;
  callbackPath: string;
};

const OAUTH_CARDS = [
  {
    id: 'google_calendar',
    name: 'Google Calendar',
    description: 'Sync interview events to Google Calendar.',
    icon: Calendar,
    connect: true,
    setupUrl: 'https://console.cloud.google.com/apis/credentials',
  },
  {
    id: 'outlook',
    name: 'Outlook / Microsoft 365',
    description: 'Sync interviews to Outlook calendar.',
    icon: Calendar,
    connect: true,
    setupUrl: 'https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade',
  },
  {
    id: 'slack',
    name: 'Slack',
    description: 'Hiring notifications in your Slack workspace.',
    icon: MessageSquare,
    connect: true,
    setupUrl: 'https://api.slack.com/apps',
  },
  {
    id: 'quickbooks',
    name: 'QuickBooks Online',
    description: 'Push payroll journals to QuickBooks.',
    icon: BookOpen,
    connect: true,
    setupUrl: 'https://developer.intuit.com/app/developer/myapps',
  },
  {
    id: 'xero',
    name: 'Xero',
    description: 'Push payroll journals to Xero.',
    icon: BookOpen,
    connect: true,
    setupUrl: 'https://developer.xero.com/app/manage',
  },
] as const;

const KEY_CARDS = [
  {
    id: 'teams',
    name: 'Microsoft Teams',
    description: 'Incoming webhook for Teams channel alerts.',
    fields: [{ key: 'webhookUrl', label: 'Webhook URL', type: 'url' }],
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    description: 'Meta Cloud API token + phone number ID.',
    fields: [
      { key: 'accessToken', label: 'Access token', type: 'password' },
      { key: 'phoneNumberId', label: 'Phone number ID', type: 'text', meta: true },
    ],
  },
  {
    id: 'checkr',
    name: 'Checkr',
    description: 'Background checks (API key). Set CHECKR_WEBHOOK_SECRET in env for webhooks.',
    fields: [{ key: 'accessToken', label: 'API key', type: 'password' }],
  },
  {
    id: 'docusign',
    name: 'DocuSign',
    description: 'eSignature — Integration Key (client ID), secret, and account ID.',
    fields: [
      { key: 'accessToken', label: 'Client secret', type: 'password' },
      { key: 'clientId', label: 'Integration Key (client ID)', type: 'text', meta: true },
      { key: 'accountId', label: 'Account ID', type: 'text', meta: true },
      { key: 'baseUrl', label: 'REST base URL (optional)', type: 'text', meta: true },
    ],
  },
  {
    id: 'linkedin',
    name: 'LinkedIn Jobs',
    description: 'Partner Jobs API access token (BYOK).',
    fields: [{ key: 'accessToken', label: 'Access token', type: 'password' }],
  },
  {
    id: 'indeed',
    name: 'Indeed',
    description: 'Indeed Employer / Ads API key (BYOK).',
    fields: [{ key: 'accessToken', label: 'API key', type: 'password' }],
  },
  {
    id: 'naukri',
    name: 'Naukri',
    description: 'Naukri recruiter API key (BYOK).',
    fields: [{ key: 'accessToken', label: 'API key', type: 'password' }],
  },
  {
    id: 'zoho_books',
    name: 'Zoho Books',
    description: 'OAuth access token + Zoho organization ID for journals.',
    fields: [
      { key: 'accessToken', label: 'OAuth access token', type: 'password' },
      { key: 'organizationId', label: 'Zoho organization ID', type: 'text', meta: true },
      { key: 'expenseAccountId', label: 'Expense account ID', type: 'text', meta: true },
      { key: 'liabilityAccountId', label: 'Liability account ID', type: 'text', meta: true },
      { key: 'bankAccountId', label: 'Bank account ID', type: 'text', meta: true },
    ],
  },
  {
    id: 'scim',
    name: 'SCIM provisioning',
    description: 'Bearer token for Okta/Azure AD user sync.',
    fields: [{ key: 'accessToken', label: 'SCIM bearer token', type: 'password' }],
  },
] as const;

function statusOf(rows: IntegrationRow[], id: string) {
  return rows.find((r) => r.provider === id);
}

function IntegrationsInner() {
  const { success, error } = useToast();
  const searchParams = useSearchParams();
  const [rows, setRows] = useState<IntegrationRow[]>([]);
  const [oauthStatuses, setOauthStatuses] = useState<OAuthProviderStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [forms, setForms] = useState<Record<string, Record<string, string>>>({});
  const [openOAuthSetup, setOpenOAuthSetup] = useState<string | null>(
    searchParams.get('setup') === '1' ? searchParams.get('provider') : null,
  );
  const [copiedCallback, setCopiedCallback] = useState<string | null>(null);
  const [appOrigin, setAppOrigin] = useState('');

  useEffect(() => {
    setAppOrigin(window.location.origin);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/integrations', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // Still show the connect UI — status badges may be empty
        setRows([]);
        if (data.error && data.error !== 'Unauthorized') {
          error('Could not load status', typeof data.error === 'string' ? data.error : 'Showing defaults');
        }
        return;
      }
      setRows(data.integrations || []);
      setOauthStatuses(data.oauthProviders || []);
      setForms((current) => {
        const next = { ...current };
        for (const provider of data.oauthProviders || []) {
          if (provider.clientId && !next[provider.provider]?.clientId) {
            next[provider.provider] = {
              ...(next[provider.provider] || {}),
              clientId: provider.clientId,
            };
          }
        }
        return next;
      });
    } catch (e) {
      setRows([]);
      console.warn('[integrations]', e);
    } finally {
      setLoading(false);
    }
  }, [error]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const connected = searchParams.get('connected');
    const err = searchParams.get('error');
    const focus = searchParams.get('provider');
    if (connected) success('Connected', `${connected.replace(/_/g, ' ')} is ready`);
    if (err) error('Connection failed', decodeURIComponent(err));
    if (focus && typeof document !== 'undefined') {
      const el = document.getElementById(`integration-${focus}`);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
        el.classList.add('ring-2', 'ring-brand-400', 'ring-offset-2');
        setTimeout(() => el.classList.remove('ring-2', 'ring-brand-400', 'ring-offset-2'), 2500);
      }
    }
  }, [searchParams, success, error]);

  async function disconnect(provider: string) {
    setBusy(provider);
    try {
      const res = await fetch(`/api/integrations/oauth/${provider}/disconnect`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Disconnect failed');
      success('Disconnected');
      await load();
    } catch {
      error('Disconnect failed');
    } finally {
      setBusy(null);
    }
  }

  async function saveKeyCard(provider: string, fields: readonly { key: string; meta?: boolean }[]) {
    setBusy(provider);
    const form = forms[provider] || {};
    const metadata: Record<string, string> = {};
    const body: Record<string, unknown> = { provider, enabled: true };
    for (const f of fields) {
      const val = form[f.key]?.trim();
      if (!val) continue;
      if (f.meta) metadata[f.key] = val;
      else if (f.key === 'webhookUrl') body.webhookUrl = val;
      else if (f.key === 'accessToken') body.accessToken = val;
      else metadata[f.key] = val;
    }
    if (Object.keys(metadata).length) body.metadata = metadata;
    try {
      const res = await fetch('/api/settings/integrations', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Save failed');
      }
      success('Saved', `${provider} credentials updated`);
      setForms((p) => ({ ...p, [provider]: {} }));
      await load();
    } catch (e) {
      error('Save failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setBusy(null);
    }
  }

  async function saveOAuthApp(provider: string) {
    const form = forms[provider] || {};
    const clientId = form.clientId?.trim();
    const clientSecret = form.clientSecret?.trim();
    if (!clientId || !clientSecret) {
      error('Credentials required', 'Enter both the OAuth Client ID and Client Secret.');
      return;
    }
    setBusy(`oauth-${provider}`);
    try {
      const res = await fetch('/api/settings/integrations', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          enabled: false,
          metadata: { clientId, clientSecret },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save OAuth app');
      success('OAuth app saved', 'You can now connect this integration.');
      setForms((current) => ({
        ...current,
        [provider]: { ...current[provider], clientSecret: '' },
      }));
      setOpenOAuthSetup(null);
      await load();
    } catch (e) {
      error('Save failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setBusy(null);
    }
  }

  async function testConnection(provider: string) {
    setBusy(`test-${provider}`);
    try {
      const res = await fetch('/api/settings/integrations/test', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Connection test failed');
      }
      success('Connected', data.accountName || `${provider} OK`);
    } catch (e) {
      error('Test failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <PageShell>
      <PageHeader
        icon={Link2}
        title="Integrations"
        subtitle="Connect once with OAuth or paste API credentials. Tokens stay encrypted for your organization."
      />

      {loading ? (
        <div className="flex items-center gap-2 text-stone-500 py-16 justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-brand-500" /> Loading…
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-400 px-0.5">
              One-click OAuth
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {OAUTH_CARDS.map((card) => {
                const st = statusOf(rows, card.id);
                const connected = !!(st?.enabled && st.hasToken);
                const oauthStatus = oauthStatuses.find((item) => item.provider === card.id);
                const configured = !!oauthStatus?.configured;
                const setupOpen = openOAuthSetup === card.id;
                const Icon = card.icon;
                return (
                  <div
                    id={`integration-${card.id}`}
                    key={card.id}
                    className={`rounded-2xl border bg-white p-5 flex flex-col gap-3 shadow-[var(--shadow-card)] transition-all ${
                      setupOpen ? 'border-brand-300 ring-2 ring-brand-100' : 'border-stone-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-stone-900">{card.name}</h3>
                          {connected && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md">
                              <CheckCircle2 className="w-3 h-3" /> Connected
                            </span>
                          )}
                          {!connected && configured && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md">
                              <Check className="w-3 h-3" /> App configured
                            </span>
                          )}
                          {!configured && (
                            <span className="text-[10px] font-bold uppercase tracking-wide text-amber-700 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-md">
                              Setup required
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">{card.description}</p>
                      </div>
                    </div>
                    {setupOpen && (
                      <div className="rounded-xl border border-brand-100 bg-brand-50/40 p-4 space-y-3">
                        <div>
                          <p className="text-sm font-bold text-stone-900">OAuth app credentials</p>
                          <p className="text-xs text-stone-500 mt-0.5">
                            Create an OAuth app in {card.name}, then paste its credentials here.
                            They are encrypted for this organization.
                          </p>
                          <a
                            href={card.setupUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline mt-2"
                          >
                            Open {card.name} developer console
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                        <label className="block text-xs font-semibold text-stone-600">
                          Client ID
                          <input
                            type="text"
                            autoComplete="off"
                            value={forms[card.id]?.clientId || ''}
                            onChange={(e) =>
                              setForms((current) => ({
                                ...current,
                                [card.id]: {
                                  ...(current[card.id] || {}),
                                  clientId: e.target.value,
                                },
                              }))
                            }
                            className="mt-1 input-ats"
                            placeholder="OAuth Client ID"
                          />
                        </label>
                        <label className="block text-xs font-semibold text-stone-600">
                          Client Secret
                          <input
                            type="password"
                            autoComplete="new-password"
                            value={forms[card.id]?.clientSecret || ''}
                            onChange={(e) =>
                              setForms((current) => ({
                                ...current,
                                [card.id]: {
                                  ...(current[card.id] || {}),
                                  clientSecret: e.target.value,
                                },
                              }))
                            }
                            className="mt-1 input-ats"
                            placeholder={configured ? '•••••••• (enter to replace)' : 'OAuth Client Secret'}
                          />
                        </label>
                        <div>
                          <p className="text-xs font-semibold text-stone-600 mb-1">Authorized redirect URI</p>
                          <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2">
                            <code className="text-[11px] text-stone-600 break-all flex-1">
                              {appOrigin}{oauthStatus?.callbackPath || `/api/integrations/oauth/${card.id}/callback`}
                            </code>
                            <button
                              type="button"
                              title="Copy callback URL"
                              onClick={() => {
                                const callback = `${appOrigin}${oauthStatus?.callbackPath || `/api/integrations/oauth/${card.id}/callback`}`;
                                void navigator.clipboard.writeText(callback);
                                setCopiedCallback(card.id);
                                setTimeout(() => setCopiedCallback(null), 1600);
                              }}
                              className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 flex-shrink-0"
                            >
                              {copiedCallback === card.id ? (
                                <Check className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy === `oauth-${card.id}`}
                            onClick={() => void saveOAuthApp(card.id)}
                            className="btn-primary !px-4 !py-2 !text-sm"
                          >
                            {busy === `oauth-${card.id}` && (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            )}
                            Save OAuth app
                          </button>
                          <button
                            type="button"
                            onClick={() => setOpenOAuthSetup(null)}
                            className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 hover:bg-white"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 mt-auto">
                      {connected && card.id === 'slack' && (
                        <button
                          type="button"
                          disabled={busy === `test-${card.id}`}
                          onClick={() => void testConnection(card.id)}
                          className="px-3 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                        >
                          {busy === `test-${card.id}` ? 'Testing…' : 'Test'}
                        </button>
                      )}
                      {connected ? (
                        <button
                          type="button"
                          disabled={busy === card.id}
                          onClick={() => void disconnect(card.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-stone-200 text-stone-700 hover:bg-stone-50"
                        >
                          {busy === card.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Unplug className="w-4 h-4" />
                          )}
                          Disconnect
                        </button>
                      ) : configured ? (
                        <a
                          href={`/api/integrations/oauth/${card.id}/start?returnUrl=${encodeURIComponent('/dashboard/settings/integrations')}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-500/20"
                        >
                          <ExternalLink className="w-4 h-4" />
                          Connect
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setOpenOAuthSetup(card.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-500/20"
                        >
                          <Settings className="w-4 h-4" />
                          Set up OAuth app
                        </button>
                      )}
                      {configured && !connected && (
                        <button
                          type="button"
                          onClick={() => setOpenOAuthSetup(setupOpen ? null : card.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-stone-200 text-stone-600 hover:bg-stone-50"
                        >
                          <Settings className="w-4 h-4" />
                          App settings
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-400 px-0.5">
              API keys & webhooks
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {KEY_CARDS.map((card) => {
                const st = statusOf(rows, card.id);
                const connected = !!(st?.enabled && (st.hasToken || st.webhookUrl));
                const Icon =
                  card.id === 'checkr' || card.id === 'scim'
                    ? Shield
                    : card.id === 'docusign'
                      ? KeyRound
                      : card.id === 'whatsapp' || card.id === 'teams'
                        ? MessageSquare
                        : card.id === 'linkedin' || card.id === 'indeed' || card.id === 'naukri'
                          ? ExternalLink
                          : String(card.id).includes('razor') || String(card.id) === 'cashfree'
                            ? Wallet
                            : KeyRound;
                return (
                  <div
                    id={`integration-${card.id}`}
                    key={card.id}
                    className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] flex flex-col transition-shadow"
                  >
                    <div className="flex items-start gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-stone-900">{card.name}</h3>
                          {connected && (
                            <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md">
                              Configured
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">{card.description}</p>
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-1 flex-1">
                      {card.fields.map((f) => (
                        <label key={f.key} className="block text-xs font-semibold text-stone-600">
                          {f.label}
                          <input
                            type={f.type}
                            autoComplete="off"
                            placeholder={connected ? '•••••••• (leave blank to keep)' : ''}
                            className="mt-1 w-full px-3 py-2.5 rounded-xl border border-stone-200 text-sm font-medium outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 bg-stone-50/50 focus:bg-white"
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
                    <div className="flex flex-wrap gap-2 mt-3">
                      <button
                        type="button"
                        disabled={busy === card.id || busy === `test-${card.id}`}
                        onClick={() => void saveKeyCard(card.id, card.fields)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-60 shadow-sm shadow-brand-500/20"
                      >
                        {busy === card.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        Save
                      </button>
                      {connected && ['checkr', 'whatsapp', 'linkedin', 'indeed', 'naukri'].includes(card.id) && (
                        <button
                          type="button"
                          disabled={busy === card.id || busy === `test-${card.id}`}
                          onClick={() => void testConnection(card.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-brand-200 text-brand-800 bg-brand-50 hover:bg-brand-100 disabled:opacity-60"
                        >
                          {busy === `test-${card.id}` ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Link2 className="w-4 h-4" />
                          )}
                          Test
                        </button>
                      )}
                      {connected && (
                        <button
                          type="button"
                          disabled={busy === card.id}
                          onClick={() => void disconnect(card.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-stone-200 hover:bg-stone-50"
                        >
                          <Unplug className="w-4 h-4" /> Disconnect
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <p className="text-xs text-stone-500 border-t border-stone-100 pt-4">
            DocuSign:{' '}
            <Link href="/dashboard/esignature" className="text-brand-700 font-medium hover:underline">
              E-Signature
            </Link>
            {' · '}
            Webhooks:{' '}
            <Link href="/dashboard/settings/webhooks" className="text-brand-700 font-medium hover:underline">
              Settings → Webhooks
            </Link>
          </p>
        </>
      )}
    </PageShell>
  );
}

export default function IntegrationsSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 text-stone-500">
          <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
        </div>
      }
    >
      <IntegrationsInner />
    </Suspense>
  );
}
