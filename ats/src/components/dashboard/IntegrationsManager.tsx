'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Link2, CheckCircle2, Loader2, ExternalLink, Unplug, KeyRound,
  Calendar, MessageSquare, BookOpen, Shield, Settings, Copy, Check,
  Linkedin, Search, FileSignature, Video, Building2, Users2, Sparkles,
  AlertTriangle, PlugZap,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { useLocale } from '@/components/providers/LocaleProvider';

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

type KeyField = { key: string; label: string; type: string; meta?: boolean; hint?: string };

const OAUTH_CARDS = [
  {
    id: 'google_calendar',
    name: 'Google Calendar',
    description: 'Sync interview events to Google Calendar.',
    icon: Calendar,
    accent: 'from-sky-500 to-blue-600',
    tag: 'Calendar',
    setupUrl: 'https://console.cloud.google.com/apis/credentials',
  },
  {
    id: 'outlook',
    name: 'Outlook / Microsoft 365',
    description: 'Sync interviews to Outlook calendar.',
    icon: Calendar,
    accent: 'from-blue-600 to-indigo-600',
    tag: 'Calendar',
    setupUrl: 'https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade',
  },
  {
    id: 'slack',
    name: 'Slack',
    description: 'Hiring notifications in your Slack workspace.',
    icon: MessageSquare,
    accent: 'from-violet-500 to-purple-600',
    tag: 'Chat',
    setupUrl: 'https://api.slack.com/apps',
  },
  {
    id: 'quickbooks',
    name: 'QuickBooks Online',
    description: 'Push payroll journals to QuickBooks.',
    icon: BookOpen,
    accent: 'from-emerald-500 to-teal-600',
    tag: 'Finance',
    setupUrl: 'https://developer.intuit.com/app/developer/myapps',
  },
  {
    id: 'xero',
    name: 'Xero',
    description: 'Push payroll journals to Xero.',
    icon: BookOpen,
    accent: 'from-cyan-500 to-teal-600',
    tag: 'Finance',
    setupUrl: 'https://developer.xero.com/app/manage',
  },
] as const;

const KEY_CARDS = [
  {
    id: 'teams',
    name: 'Microsoft Teams',
    description: 'Incoming webhook for Teams channel alerts.',
    icon: Video,
    accent: 'from-indigo-500 to-blue-600',
    tag: 'Comms',
    fields: [{ key: 'webhookUrl', label: 'Webhook URL', type: 'url' }],
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    description: 'Meta Cloud API token + phone number ID.',
    icon: MessageSquare,
    accent: 'from-emerald-500 to-green-600',
    tag: 'Messaging',
    fields: [
      { key: 'accessToken', label: 'Access token', type: 'password' },
      { key: 'phoneNumberId', label: 'Phone number ID', type: 'text', meta: true },
    ],
  },
  {
    id: 'checkr',
    name: 'Checkr',
    description: 'Background checks via API key.',
    icon: Shield,
    accent: 'from-amber-500 to-orange-600',
    tag: 'Compliance',
    fields: [{ key: 'accessToken', label: 'API key', type: 'password', hint: 'Set CHECKR_WEBHOOK_SECRET in env to receive webhooks.' }],
  },
  {
    id: 'docusign',
    name: 'DocuSign',
    description: 'Offer letter e-signatures.',
    icon: FileSignature,
    accent: 'from-sky-500 to-cyan-600',
    tag: 'eSign',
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
    icon: Linkedin,
    accent: 'from-blue-600 to-sky-600',
    tag: 'Job board',
    fields: [{ key: 'accessToken', label: 'Access token', type: 'password' }],
  },
  {
    id: 'indeed',
    name: 'Indeed',
    description: 'Indeed Employer / Ads API key (BYOK).',
    icon: Search,
    accent: 'from-violet-500 to-purple-600',
    tag: 'Job board',
    fields: [{ key: 'accessToken', label: 'API key', type: 'password' }],
  },
  {
    id: 'naukri',
    name: 'Naukri',
    description: 'Naukri recruiter API key (BYOK).',
    icon: Building2,
    accent: 'from-rose-500 to-pink-600',
    tag: 'Job board',
    fields: [{ key: 'accessToken', label: 'API key', type: 'password' }],
  },
  {
    id: 'zoho_books',
    name: 'Zoho Books',
    description: 'OAuth token + organization ID for journals.',
    icon: BookOpen,
    accent: 'from-teal-500 to-emerald-600',
    tag: 'Finance',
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
    description: 'Bearer token for Okta / Azure AD user sync.',
    icon: Users2,
    accent: 'from-stone-600 to-stone-800',
    tag: 'Directory',
    fields: [{ key: 'accessToken', label: 'SCIM bearer token', type: 'password' }],
  },
] as const;

function statusOf(rows: IntegrationRow[], id: string) {
  return rows.find((r) => r.provider === id);
}

type ActiveSetup = { kind: 'oauth' | 'key'; id: string } | null;

type IntegrationsManagerProps = {
  /** Where OAuth flows should return to. Must start with `/dashboard/`. */
  returnUrl?: string;
};

export default function IntegrationsManager({
  returnUrl = '/dashboard/settings?tab=integrations',
}: IntegrationsManagerProps) {
  const { t } = useLocale();
  const { success, error } = useToast();
  const [rows, setRows] = useState<IntegrationRow[]>([]);
  const [oauthStatuses, setOauthStatuses] = useState<OAuthProviderStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [forms, setForms] = useState<Record<string, Record<string, string>>>({});
  const [activeSetup, setActiveSetup] = useState<ActiveSetup>(null);
  const [copiedCallback, setCopiedCallback] = useState<string | null>(null);
  const [appOrigin, setAppOrigin] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [disconnectId, setDisconnectId] = useState<string | null>(null);
  const deepLinkHandled = useRef(false);

  useEffect(() => {
    setAppOrigin(window.location.origin);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/integrations', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRows([]);
        if (data.error && data.error !== 'Unauthorized') {
          error(
            t('settings.integrations.toast.loadFailed'),
            typeof data.error === 'string' ? data.error : t('settings.integrations.toast.loadFailedDesc'),
          );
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
  }, [error, t]);

  useEffect(() => {
    void load();
  }, [load]);

  // Read deep-link params client-side (no useSearchParams → no Suspense requirement,
  // so this manager can embed directly inside the Settings tab). Waits for the first
  // load so we can skip the setup dialog for providers that are already configured.
  useEffect(() => {
    if (loading || deepLinkHandled.current) return;
    deepLinkHandled.current = true;

    const params = new URLSearchParams(window.location.search);
    const connected = params.get('connected');
    const err = params.get('error');
    const focus = params.get('provider');
    const forceSetup = params.get('setup') === '1';
    if (connected) {
      success(
        t('settings.integrations.toast.connected'),
        t('settings.integrations.toast.connectedReady', { name: connected.replace(/_/g, ' ') }),
      );
    }
    if (err) error(t('settings.integrations.toast.connectionFailed'), decodeURIComponent(err));
    if (!focus) return;

    if (OAUTH_CARDS.some((c) => c.id === focus)) {
      const alreadyConfigured = oauthStatuses.some((o) => o.provider === focus && o.configured);
      if (forceSetup || !alreadyConfigured) setActiveSetup({ kind: 'oauth', id: focus });
    } else if (KEY_CARDS.some((c) => c.id === focus)) {
      setActiveSetup({ kind: 'key', id: focus });
    }

    const el = document.getElementById(`integration-${focus}`);
    if (el) {
      setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
      el.classList.add('ring-2', 'ring-brand-400', 'ring-offset-2');
      setTimeout(() => el.classList.remove('ring-2', 'ring-brand-400', 'ring-offset-2'), 2500);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  async function disconnect(provider: string) {
    setBusy(provider);
    try {
      const res = await fetch(`/api/integrations/oauth/${provider}/disconnect`, {
        method: 'POST',
        credentials: 'include',
      });
      // Key-based integrations also clear via settings PUT with enabled:false
      if (!res.ok) {
        const clear = await fetch('/api/settings/integrations', {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider, enabled: false, accessToken: '', webhookUrl: null }),
        });
        if (!clear.ok) throw new Error('Disconnect failed');
      }
      success(
        t('settings.integrations.toast.disconnected'),
        t('settings.integrations.toast.disconnectedDesc', { name: provider.replace(/_/g, ' ') }),
      );
      await load();
    } catch {
      error(t('settings.integrations.toast.disconnectFailed'));
    } finally {
      setBusy(null);
      setDisconnectId(null);
    }
  }

  async function saveKeyCard(provider: string, fields: readonly KeyField[]) {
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
        throw new Error(err.error || t('settings.integrations.toast.saveFailed'));
      }
      success(
        t('settings.integrations.toast.saved'),
        t('settings.integrations.toast.savedDesc', { name: provider.replace(/_/g, ' ') }),
      );
      setForms((p) => ({ ...p, [provider]: {} }));
      setActiveSetup(null);
      await load();
    } catch (e) {
      error(
        t('settings.integrations.toast.saveFailed'),
        e instanceof Error ? e.message : t('settings.integrations.toast.unknownError'),
      );
    } finally {
      setBusy(null);
    }
  }

  async function saveOAuthApp(provider: string) {
    const form = forms[provider] || {};
    const clientId = form.clientId?.trim();
    const clientSecret = form.clientSecret?.trim();
    if (!clientId || !clientSecret) {
      error(
        t('settings.integrations.toast.credentialsRequired'),
        t('settings.integrations.toast.credentialsRequiredDesc'),
      );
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
      if (!res.ok) throw new Error(data.error || t('settings.integrations.toast.saveFailed'));
      success(t('settings.integrations.toast.oauthSaved'), t('settings.integrations.toast.oauthSavedDesc'));
      setForms((current) => ({
        ...current,
        [provider]: { ...current[provider], clientSecret: '' },
      }));
      setActiveSetup(null);
      await load();
    } catch (e) {
      error(
        t('settings.integrations.toast.saveFailed'),
        e instanceof Error ? e.message : t('settings.integrations.toast.unknownError'),
      );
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
        throw new Error(data.error || t('settings.integrations.toast.testFailed'));
      }
      success(t('settings.integrations.toast.connected'), data.accountName || `${provider} OK`);
    } catch (e) {
      error(
        t('settings.integrations.toast.testFailed'),
        e instanceof Error ? e.message : t('settings.integrations.toast.unknownError'),
      );
    } finally {
      setBusy(null);
    }
  }

  const connectHref = (id: string) =>
    `/api/integrations/oauth/${id}/start?returnUrl=${encodeURIComponent(returnUrl)}`;

  const callbackFor = (id: string) => {
    const st = oauthStatuses.find((o) => o.provider === id);
    return `${appOrigin}${st?.callbackPath || `/api/integrations/oauth/${id}/callback`}`;
  };

  const setField = (provider: string, key: string, value: string) =>
    setForms((current) => ({
      ...current,
      [provider]: { ...(current[provider] || {}), [key]: value },
    }));

  const stats = useMemo(() => {
    const oauthConnected = OAUTH_CARDS.filter((c) => {
      const st = statusOf(rows, c.id);
      return !!(st?.enabled && st.hasToken);
    }).length;
    const keysConfigured = KEY_CARDS.filter((c) => {
      const st = statusOf(rows, c.id);
      return !!(st?.enabled && (st.hasToken || st.webhookUrl));
    }).length;
    const total = OAUTH_CARDS.length + KEY_CARDS.length;
    return {
      live: oauthConnected + keysConfigured,
      total,
      pending: total - (oauthConnected + keysConfigured),
    };
  }, [rows]);

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-3 text-stone-500 py-20 justify-center">
        <div className="relative">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center">
            <PlugZap className="w-6 h-6 text-brand-500" />
          </div>
          <Loader2 className="w-4 h-4 animate-spin text-brand-500 absolute -bottom-1 -right-1" />
        </div>
        <p className="text-sm font-medium">{t('settings.integrations.loading')}</p>
      </div>
    );
  }

  const oauthModalCard = activeSetup?.kind === 'oauth'
    ? OAUTH_CARDS.find((c) => c.id === activeSetup.id)
    : undefined;
  const keyModalCard = activeSetup?.kind === 'key'
    ? KEY_CARDS.find((c) => c.id === activeSetup.id)
    : undefined;

  const q = searchQuery.trim().toLowerCase();
  const matchesQuery = (name: string, description: string, tag: string) =>
    !q ||
    name.toLowerCase().includes(q) ||
    description.toLowerCase().includes(q) ||
    tag.toLowerCase().includes(q);

  const filteredOauth = OAUTH_CARDS.filter((card) => {
    if (typeFilter === 'keys') return false;
    if (!matchesQuery(card.name, card.description, card.tag)) return false;
    const st = statusOf(rows, card.id);
    const connected = !!(st?.enabled && st.hasToken);
    if (statusFilter === 'CONNECTED' && !connected) return false;
    if (statusFilter === 'AVAILABLE' && connected) return false;
    return true;
  });

  const filteredKeys = KEY_CARDS.filter((card) => {
    if (typeFilter === 'oauth') return false;
    if (!matchesQuery(card.name, card.description, card.tag)) return false;
    const st = statusOf(rows, card.id);
    const connected = !!(st?.enabled && (st.hasToken || st.webhookUrl));
    if (statusFilter === 'CONNECTED' && !connected) return false;
    if (statusFilter === 'AVAILABLE' && connected) return false;
    return true;
  });

  const disconnectName =
    OAUTH_CARDS.find((c) => c.id === disconnectId)?.name ||
    KEY_CARDS.find((c) => c.id === disconnectId)?.name ||
    disconnectId;

  return (
    <div className="space-y-6">
      {/* Connection summary */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-brand-500/25 flex-shrink-0">
              <PlugZap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-stone-900">
                {t('settings.integrations.ofConnected', {
                  live: String(stats.live),
                  total: String(stats.total),
                })}
              </p>
              <p className="text-xs text-stone-500">{t('settings.integrations.encryptedHint')}</p>
            </div>
          </div>
          <div className="h-9 w-px bg-stone-200 hidden sm:block" />
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t('settings.integrations.live', { count: String(stats.live) })}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-50 text-stone-500 border border-stone-200">
              {t('settings.integrations.availableCount', { count: String(stats.pending) })}
            </span>
          </div>
          <div className="flex-1" />
          <div className="flex-1 min-w-[140px] sm:max-w-xs">
            <div className="h-1.5 rounded-full bg-stone-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-500 transition-all duration-500"
                style={{ width: `${Math.round((stats.live / Math.max(1, stats.total)) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('settings.integrations.searchPlaceholder')}
              className="input-ats input-icon-left"
            />
          </div>
          <div className="w-full lg:w-44">
            <PremiumSelect
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: 'ALL', label: t('settings.integrations.filter.allTypes') },
                { value: 'oauth', label: t('settings.integrations.filter.oauth'), icon: <ExternalLink className="w-3.5 h-3.5" /> },
                { value: 'keys', label: t('settings.integrations.filter.keys'), icon: <KeyRound className="w-3.5 h-3.5" /> },
              ]}
              placeholder={t('settings.integrations.filter.allTypes')}
            />
          </div>
          <div className="w-full lg:w-44">
            <PremiumSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'ALL', label: t('settings.integrations.filter.allStatuses') },
                { value: 'CONNECTED', label: t('settings.integrations.filter.connected'), icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
                { value: 'AVAILABLE', label: t('settings.integrations.filter.available'), icon: <PlugZap className="w-3.5 h-3.5" /> },
              ]}
              placeholder={t('settings.integrations.filter.allStatuses')}
            />
          </div>
        </div>
      </div>

      {/* ---------- OAuth ---------- */}
      {(typeFilter === 'ALL' || typeFilter === 'oauth') && (
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-400">{t('settings.integrations.section.oauth')}</h2>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md">
            <Sparkles className="w-3 h-3" /> {t('settings.integrations.section.recommended')}
          </span>
        </div>
        {filteredOauth.length === 0 ? (
          <p className="text-sm text-stone-400 py-6 text-center border border-dashed border-stone-200 rounded-2xl">{t('settings.integrations.empty.oauth')}</p>
        ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredOauth.map((card) => {
            const st = statusOf(rows, card.id);
            const connected = !!(st?.enabled && st.hasToken);
            const oauthStatus = oauthStatuses.find((item) => item.provider === card.id);
            const configured = !!oauthStatus?.configured;
            const Icon = card.icon;
            return (
              <div
                id={`integration-${card.id}`}
                key={card.id}
                className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[var(--shadow-card)] hover:border-brand-200 hover:shadow-md transition-all"
              >
                <div className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b ${card.accent}`} />
                <div className="p-5 pl-6 flex flex-col h-full gap-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.accent} flex items-center justify-center text-white shadow-sm flex-shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-stone-900 truncate">{card.name}</h3>
                        <span className="text-[9px] font-bold uppercase tracking-wide text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded">
                          {card.tag}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1 leading-relaxed">{card.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {connected ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        {t('settings.integrations.status.connected')}
                      </span>
                    ) : configured ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700">
                        <Check className="w-3.5 h-3.5" />
                        {t('settings.integrations.status.appConfigured')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-700">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {t('settings.integrations.status.setupRequired')}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 mt-auto pt-1">
                    {connected ? (
                      <>
                        {card.id === 'slack' && (
                          <button
                            type="button"
                            disabled={busy === `test-${card.id}`}
                            onClick={() => void testConnection(card.id)}
                            className="px-3.5 py-2 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                          >
                            {busy === `test-${card.id}`
                              ? t('settings.integrations.action.testing')
                              : t('settings.integrations.action.test')}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy === card.id}
                          onClick={() => setDisconnectId(card.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-stone-200 text-stone-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
                        >
                          {busy === card.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unplug className="w-4 h-4" />}
                          {t('settings.integrations.action.disconnect')}
                        </button>
                      </>
                    ) : configured ? (
                      <>
                        <a
                          href={connectHref(card.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-500/20"
                        >
                          <ExternalLink className="w-4 h-4" />
                          {t('settings.integrations.action.connect')}
                        </a>
                        <button
                          type="button"
                          onClick={() => setActiveSetup({ kind: 'oauth', id: card.id })}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-stone-200 text-stone-600 hover:bg-stone-50"
                        >
                          <Settings className="w-4 h-4" />
                          {t('settings.integrations.action.appSettings')}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveSetup({ kind: 'oauth', id: card.id })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-500/20"
                      >
                        <Settings className="w-4 h-4" />
                        {t('settings.integrations.action.setupOauth')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </section>
      )}

      {/* ---------- API keys ---------- */}
      {(typeFilter === 'ALL' || typeFilter === 'keys') && (
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-stone-400 px-0.5">
          {t('settings.integrations.section.keys')}
        </h2>
        {filteredKeys.length === 0 ? (
          <p className="text-sm text-stone-400 py-6 text-center border border-dashed border-stone-200 rounded-2xl">{t('settings.integrations.empty.keys')}</p>
        ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredKeys.map((card) => {
            const st = statusOf(rows, card.id);
            const connected = !!(st?.enabled && (st.hasToken || st.webhookUrl));
            const Icon = card.icon;
            return (
              <div
                id={`integration-${card.id}`}
                key={card.id}
                className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[var(--shadow-card)] hover:border-brand-200 hover:shadow-md transition-all"
              >
                <div className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b ${card.accent} opacity-60 group-hover:opacity-100 transition-opacity`} />
                <div className="p-5 pl-6 flex flex-col h-full gap-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.accent} flex items-center justify-center text-white shadow-sm flex-shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-stone-900 truncate">{card.name}</h3>
                        <span className="text-[9px] font-bold uppercase tracking-wide text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded">
                          {card.tag}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-1 leading-relaxed">{card.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {connected ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        {t('settings.integrations.status.configured')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-400">
                        <KeyRound className="w-3.5 h-3.5" />
                        {t('settings.integrations.status.notConfigured')}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 mt-auto pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveSetup({ kind: 'key', id: card.id })}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold ${
                        connected
                          ? 'border border-stone-200 text-stone-600 hover:bg-stone-50'
                          : 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-500/20'
                      }`}
                    >
                      <Settings className="w-4 h-4" />
                      {connected
                        ? t('settings.integrations.action.editCredentials')
                        : t('settings.integrations.action.setup')}
                    </button>
                    {connected && ['checkr', 'whatsapp', 'linkedin', 'indeed', 'naukri'].includes(card.id) && (
                      <button
                        type="button"
                        disabled={busy === `test-${card.id}`}
                        onClick={() => void testConnection(card.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-brand-200 text-brand-800 bg-brand-50 hover:bg-brand-100 disabled:opacity-60"
                      >
                        {busy === `test-${card.id}` ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                        {t('settings.integrations.action.test')}
                      </button>
                    )}
                    {connected && (
                      <button
                        type="button"
                        disabled={busy === card.id}
                        onClick={() => setDisconnectId(card.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-stone-200 text-stone-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
                      >
                        <Unplug className="w-4 h-4" /> {t('settings.integrations.action.disconnect')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </section>
      )}

      <ConfirmModal
        open={!!disconnectId}
        title={t('settings.integrations.disconnectTitle', { name: disconnectName || '' })}
        description={t('settings.integrations.disconnectDesc')}
        confirmLabel={t('settings.integrations.action.disconnect')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        loading={!!disconnectId && busy === disconnectId}
        onClose={() => setDisconnectId(null)}
        onConfirm={() => {
          if (disconnectId) void disconnect(disconnectId);
        }}
      />

      <p className="text-xs text-stone-500 border-t border-stone-100 pt-4">
        {t('settings.integrations.footer.docusign')}{' '}
        <Link href="/dashboard/esignature" className="text-brand-700 font-medium hover:underline">
          {t('settings.integrations.footer.esignature')}
        </Link>
        {' · '}
        {t('settings.integrations.footer.webhooks')}{' '}
        <Link href="/dashboard/settings/webhooks" className="text-brand-700 font-medium hover:underline">
          {t('settings.integrations.footer.webhooksLink')}
        </Link>
      </p>

      {/* ---------- OAuth setup modal ---------- */}
      <Modal
        open={!!oauthModalCard}
        onClose={() => setActiveSetup(null)}
        size="lg"
      >
        {oauthModalCard && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 pr-8">
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${oauthModalCard.accent} flex items-center justify-center text-white shadow-lg flex-shrink-0`}>
                <oauthModalCard.icon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-stone-900">
                  {t('settings.integrations.modal.connectTitle', { name: oauthModalCard.name })}
                </h2>
                <p className="text-sm text-stone-500 mt-0.5">
                  {t('settings.integrations.modal.connectDesc')}
                </p>
              </div>
            </div>

            {/* Step 1 */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">1</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stone-900">{t('settings.integrations.modal.step1Title')}</p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {t('settings.integrations.modal.step1Desc')}
                  </p>
                  <a
                    href={oauthModalCard.setupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-2.5 px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-semibold text-brand-700 hover:bg-brand-50 hover:border-brand-200 transition-colors"
                  >
                    {t('settings.integrations.modal.openConsole', { name: oauthModalCard.name })}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">2</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stone-900">{t('settings.integrations.modal.step2Title')}</p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {t('settings.integrations.modal.step2Desc')}
                  </p>
                  <div className="mt-2.5 flex items-stretch gap-2">
                    <code className="flex-1 min-w-0 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-[11px] sm:text-xs text-stone-700 font-mono break-all leading-relaxed">
                      {callbackFor(oauthModalCard.id)}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(callbackFor(oauthModalCard.id));
                        setCopiedCallback(oauthModalCard.id);
                        setTimeout(() => setCopiedCallback(null), 1600);
                      }}
                      className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-600 hover:bg-stone-50 transition-colors"
                    >
                      {copiedCallback === oauthModalCard.id ? (
                        <><Check className="w-4 h-4 text-emerald-600" /> {t('settings.integrations.modal.copied')}</>
                      ) : (
                        <><Copy className="w-4 h-4" /> {t('settings.integrations.modal.copy')}</>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="rounded-2xl border border-brand-200 bg-brand-50/40 p-4">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">3</span>
                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <p className="text-sm font-bold text-stone-900">{t('settings.integrations.modal.step3Title')}</p>
                    <p className="text-xs text-stone-500 mt-0.5">{t('settings.integrations.modal.step3Desc')}</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-stone-600">
                      {t('settings.integrations.modal.clientId')}
                      <input
                        type="text"
                        autoComplete="off"
                        value={forms[oauthModalCard.id]?.clientId || ''}
                        onChange={(e) => setField(oauthModalCard.id, 'clientId', e.target.value)}
                        className="input-ats mt-1.5"
                        placeholder={t('settings.integrations.modal.clientIdPlaceholder')}
                      />
                    </label>
                    <label className="block text-xs font-semibold text-stone-600">
                      {t('settings.integrations.modal.clientSecret')}
                      <input
                        type="password"
                        autoComplete="new-password"
                        value={forms[oauthModalCard.id]?.clientSecret || ''}
                        onChange={(e) => setField(oauthModalCard.id, 'clientSecret', e.target.value)}
                        className="input-ats mt-1.5"
                        placeholder={t('settings.integrations.modal.clientSecretPlaceholder')}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveSetup(null)}
                className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 hover:bg-stone-50"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={busy === `oauth-${oauthModalCard.id}`}
                onClick={() => void saveOAuthApp(oauthModalCard.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-500/20 disabled:opacity-60"
              >
                {busy === `oauth-${oauthModalCard.id}` ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                {t('settings.integrations.modal.saveOauth')}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ---------- API key setup modal ---------- */}
      <Modal
        open={!!keyModalCard}
        onClose={() => setActiveSetup(null)}
        size="md"
      >
        {keyModalCard && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 pr-8">
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${keyModalCard.accent} flex items-center justify-center text-white shadow-lg flex-shrink-0`}>
                <keyModalCard.icon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-stone-900">{keyModalCard.name}</h2>
                <p className="text-sm text-stone-500 mt-0.5">{keyModalCard.description}</p>
              </div>
            </div>

            <div className="space-y-3">
              {(keyModalCard.fields as readonly KeyField[]).map((f) => (
                <label key={f.key} className="block text-xs font-semibold text-stone-600">
                  {f.label}
                  <input
                    type={f.type}
                    autoComplete="off"
                    placeholder={
                      statusOf(rows, keyModalCard.id)?.hasToken
                        ? t('settings.integrations.modal.keepBlank')
                        : ''
                    }
                    className="input-ats mt-1.5"
                    value={forms[keyModalCard.id]?.[f.key] || ''}
                    onChange={(e) => setField(keyModalCard.id, f.key, e.target.value)}
                  />
                  {f.hint && <span className="block mt-1 text-[11px] font-normal text-stone-400">{f.hint}</span>}
                </label>
              ))}
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-stone-50 border border-stone-200 p-3">
              <Shield className="w-4 h-4 text-brand-600 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-stone-500 leading-relaxed">
                {t('settings.integrations.modal.encryptNote')}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveSetup(null)}
                className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 hover:bg-stone-50"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={busy === keyModalCard.id}
                onClick={() => void saveKeyCard(keyModalCard.id, keyModalCard.fields as readonly KeyField[])}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-500/20 disabled:opacity-60"
              >
                {busy === keyModalCard.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                {t('settings.integrations.modal.saveCredentials')}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
