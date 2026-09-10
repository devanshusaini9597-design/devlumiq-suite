'use client';

import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CreditCard,
  FileDown,
  Globe2,
  Loader2,
  Shield,
  CheckCircle2,
  Users,
  Crown,
  MonitorSmartphone,
  Network,
} from 'lucide-react';
import Link from 'next/link';
import {
  PortalLoading,
  PortalNoticeModal,
  PortalShell,
  usePortalSession,
} from '@/components/portal/PortalShell';
import {
  EntConfirmModal,
  EntSkeleton,
  EntToastStack,
  downloadCsv,
  extractRequestId,
  useEntToasts,
} from '@/components/enterprise/EntKit';
import { usePortalT } from '@/lib/portal-i18n';

type Tab = 'sso' | 'billing' | 'residency' | 'team' | 'audit' | 'sessions' | 'network';

interface ScimAppRow {
  app: string;
  status: string;
  enabled: boolean;
  hasToken: boolean;
  lastSyncedAt: string | null;
  configureHint: string;
}

interface SessionRow {
  id: string;
  label?: string;
  device?: string;
  ip?: string | null;
  userAgent?: string | null;
  createdAt?: string | null;
  lastSeenAt?: string | null;
  current?: boolean;
}

interface IpAllowlistRow {
  id: string;
  cidr: string;
  label?: string | null;
  createdAt?: string | null;
}

interface RegionOption {
  id: string;
  name: string;
  location?: string;
  gdprCompliant?: boolean;
  available?: boolean;
}

interface BillingView {
  plan: string;
  status: string;
  seatLimit: number | null;
  seatsUsed: number | null;
  renewsAt: string | null;
  hasSubscription: boolean;
}

interface TeamMember {
  id: string;
  email: string;
  name: string;
  role: string;
  roleLabel: string;
  isOwner: boolean;
  isActive: boolean;
  invitePending: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

type ConfirmState = {
  title: string;
  body: string;
  confirmLabel?: string;
  tone?: 'default' | 'danger';
  requireText?: string;
  onConfirm: () => void | Promise<void>;
} | null;

const TAB_IDS: Tab[] = ['sso', 'billing', 'residency', 'team', 'audit', 'sessions', 'network'];

function EnterpriseSettingsInner() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as Tab) || 'sso';
  const { session, loading: sessionLoading, logout } = usePortalSession();
  const { toasts, pushToast, dismissToast } = useEntToasts();
  const pt = usePortalT();
  const [tab, setTab] = useState<Tab>(TAB_IDS.includes(initialTab) ? initialTab : 'sso');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [testingSso, setTestingSso] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [notice, setNotice] = useState<{
    title: string;
    body: string;
    link?: string;
    linkHint?: string;
  } | null>(null);

  const [ssoEnabled, setSsoEnabled] = useState(false);
  const [ssoConfigured, setSsoConfigured] = useState(false);
  const [ssoProvider, setSsoProvider] = useState('saml');
  const [ssoDomain, setSsoDomain] = useState('');
  const [autoProvision, setAutoProvision] = useState(true);
  const [metadataUrl, setMetadataUrl] = useState('');
  const [discoveryUrl, setDiscoveryUrl] = useState('');
  const [scimOverall, setScimOverall] = useState<string | null>(null);
  const [scimApps, setScimApps] = useState<ScimAppRow[]>([]);
  const [scimLoading, setScimLoading] = useState(false);

  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsUnavailable, setSessionsUnavailable] = useState(false);

  const [ipEntries, setIpEntries] = useState<IpAllowlistRow[]>([]);
  const [ipLoading, setIpLoading] = useState(false);
  const [ipUnavailable, setIpUnavailable] = useState(false);
  const [newCidr, setNewCidr] = useState('');
  const [newCidrLabel, setNewCidrLabel] = useState('');

  const [billing, setBilling] = useState<BillingView>({
    plan: 'FREE',
    status: 'active',
    seatLimit: 5,
    seatsUsed: null,
    renewsAt: null,
    hasSubscription: false,
  });
  const [plans, setPlans] = useState<
    Array<{ plan: string; name: string; description: string; monthlyPrice: number }>
  >([]);

  const [region, setRegion] = useState('us-east');
  const [regions, setRegions] = useState<RegionOption[]>([]);

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [iAmOwner, setIAmOwner] = useState(false);
  const [smtpConfigured, setSmtpConfigured] = useState(true);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [transferToId, setTransferToId] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const loadTeam = useCallback(async () => {
    const res = await fetch('/api/platform/team');
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.team) {
      setMembers(data.team.members || []);
      setSmtpConfigured(data.team.smtpConfigured !== false);
      const meId = data.me?.id;
      setIAmOwner(
        !!(data.team.members || []).find(
          (m: TeamMember) => m.id === meId && m.isOwner,
        ),
      );
    }
  }, []);

  const loadScim = useCallback(async (tenantId: string) => {
    setScimLoading(true);
    try {
      const res = await fetch(
        `/api/platform/scim/status?tenantId=${encodeURIComponent(tenantId)}`,
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setScimOverall(data.overall || 'unknown');
        setScimApps(Array.isArray(data.apps) ? data.apps : []);
      } else {
        setScimOverall('unknown');
        setScimApps([]);
      }
    } catch {
      setScimOverall('unknown');
      setScimApps([]);
    } finally {
      setScimLoading(false);
    }
  }, []);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const res = await fetch('/api/platform/sessions');
      if (res.status === 404) {
        setSessionsUnavailable(true);
        setSessions([]);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSessionsUnavailable(true);
        setSessions([]);
        return;
      }
      setSessionsUnavailable(false);
      const list = Array.isArray(data.sessions)
        ? data.sessions
        : Array.isArray(data.items)
          ? data.items
          : Array.isArray(data)
            ? data
            : [];
      setSessions(list);
    } catch {
      setSessionsUnavailable(true);
      setSessions([]);
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  const loadIpAllowlist = useCallback(async () => {
    if (!session?.tenantId) {
      setIpUnavailable(true);
      setIpEntries([]);
      return;
    }
    setIpLoading(true);
    try {
      const res = await fetch(
        `/api/platform/ip-allowlist?tenantId=${encodeURIComponent(session.tenantId)}`,
      );
      if (res.status === 404) {
        setIpUnavailable(true);
        setIpEntries([]);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setIpUnavailable(true);
        setIpEntries([]);
        return;
      }
      setIpUnavailable(false);
      const list = Array.isArray(data.entries)
        ? data.entries
        : Array.isArray(data.items)
          ? data.items
          : Array.isArray(data.allowlist)
            ? data.allowlist
            : Array.isArray(data)
              ? data
              : [];
      setIpEntries(list);
    } catch {
      setIpUnavailable(true);
      setIpEntries([]);
    } finally {
      setIpLoading(false);
    }
  }, [session?.tenantId]);

  const load = useCallback(async (tenantId: string) => {
    setLoading(true);
    try {
      const [ssoRes, billRes, plansRes, regionsRes, configRes] = await Promise.all([
        fetch(`/api/platform/sso?tenantId=${encodeURIComponent(tenantId)}`),
        fetch(`/api/platform/billing?tenantId=${encodeURIComponent(tenantId)}`),
        fetch('/api/platform/billing?action=plans'),
        fetch('/api/platform/data-residency?action=all-regions'),
        fetch(
          `/api/platform/data-residency?action=tenant-config&tenantId=${encodeURIComponent(tenantId)}`,
        ),
        loadTeam(),
      ]);

      const ssoData = await ssoRes.json().catch(() => ({}));
      const billData = await billRes.json().catch(() => ({}));
      const plansData = await plansRes.json().catch(() => ({}));
      const regionsData = await regionsRes.json().catch(() => ({}));
      const configData = await configRes.json().catch(() => ({}));

      setSsoConfigured(!!ssoData.configured);
      setSsoEnabled(!!ssoData.enabled);
      if (ssoData.provider) setSsoProvider(ssoData.provider);
      if (typeof ssoData.autoProvision === 'boolean') setAutoProvision(ssoData.autoProvision);
      if (typeof ssoData.domain === 'string') setSsoDomain(ssoData.domain);
      if (typeof ssoData.metadataUrl === 'string') setMetadataUrl(ssoData.metadataUrl);
      else setMetadataUrl('');
      if (typeof ssoData.discoveryUrl === 'string') setDiscoveryUrl(ssoData.discoveryUrl);
      else setDiscoveryUrl('');

      void loadScim(tenantId);

      const limits = billData.limits || {};
      setBilling({
        plan: billData.billing?.plan || billData.subscription?.plan || billData.plan || 'FREE',
        status: (billData.billing?.status || billData.subscription?.status || billData.status || 'active').toLowerCase(),
        seatLimit: billData.billing?.seatLimit ?? billData.seatLimit ?? limits.maxUsers ?? null,
        seatsUsed: billData.billing?.seatsUsed ?? billData.seatsUsed ?? null,
        renewsAt: billData.billing?.renewsAt || billData.renewsAt
          ? new Date(billData.billing?.renewsAt || billData.renewsAt).toLocaleDateString()
          : null,
        hasSubscription: !!billData.hasSubscription,
      });

      setPlans(
        (plansData.plans || []).map(
          (p: { plan: string; name: string; description: string; monthlyPrice: number }) => ({
            plan: p.plan,
            name: p.name,
            description: p.description,
            monthlyPrice: p.monthlyPrice,
          }),
        ),
      );

      const available = (regionsData.regions || []).filter(
        (r: RegionOption) => r.available !== false,
      );
      setRegions(available);
      if (configData.configured && configData.config?.primaryRegion) {
        setRegion(configData.config.primaryRegion);
      } else if (available[0]?.id) {
        setRegion(available[0].id);
      }
    } catch {
      pushToast('Enterprise settings could not be loaded. Please refresh and try again.', {
        title: 'Unable to load settings',
        tone: 'danger',
      });
    } finally {
      setLoading(false);
    }
  }, [loadTeam, loadScim, pushToast]);

  useEffect(() => {
    if (session?.tenantId) void load(session.tenantId);
    else if (session) setLoading(false);
  }, [session, load]);

  useEffect(() => {
    if (!session?.tenantId) return;
    if (tab === 'sessions') void loadSessions();
    if (tab === 'network') void loadIpAllowlist();
  }, [tab, session?.tenantId, loadSessions, loadIpAllowlist]);

  const saveSso = async (e: FormEvent) => {
    e.preventDefault();
    if (!session?.tenantId) return;
    setSaving(true);
    try {
      const configureRes = await fetch('/api/platform/sso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'configure',
          tenantId: session.tenantId,
          provider: ssoProvider,
          enabled: ssoEnabled,
          autoProvision,
          domain: ssoDomain,
          enforceSso: false,
          metadataUrl: metadataUrl.trim() || undefined,
          discoveryUrl: discoveryUrl.trim() || undefined,
        }),
      });
      const configureData = await configureRes.json().catch(() => ({}));
      const requestId = extractRequestId(configureRes) || configureData.requestId || null;
      if (!configureRes.ok) {
        pushToast(configureData.error || 'Could not configure SSO for this workspace.', {
          title: 'Save failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      pushToast(
        ssoEnabled
          ? 'Single sign-on is configured and enabled for this workspace.'
          : 'SSO settings saved. Identity-provider sign-in remains disabled until you enable it.',
        { title: 'SSO updated', tone: 'ok', requestId },
      );
      setSsoConfigured(true);
      await load(session.tenantId);
    } catch {
      pushToast('A network error occurred while saving SSO settings.', {
        title: 'Save failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const testSsoConnection = async () => {
    if (!session?.tenantId) return;
    setTestingSso(true);
    try {
      const res = await fetch('/api/platform/sso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test', tenantId: session.tenantId }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || data.message || 'SSO connection test failed.', {
          title: 'Test failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      const handshake = data.handshake as string | undefined;
      const tone =
        handshake === 'passed' ? 'ok' : handshake === 'skipped' ? 'warn' : handshake === 'failed' ? 'danger' : 'ok';
      pushToast(
        data.message ||
          (handshake
            ? `IdP handshake ${handshake}.`
            : 'SSO configuration looks valid.'),
        {
          title:
            handshake === 'passed'
              ? 'Handshake passed'
              : handshake === 'skipped'
                ? 'Handshake skipped'
                : handshake === 'failed'
                  ? 'Handshake failed'
                  : 'Connection test',
          tone,
          requestId,
        },
      );
    } catch {
      pushToast('A network error occurred while testing SSO.', {
        title: 'Test failed',
        tone: 'danger',
      });
    } finally {
      setTestingSso(false);
    }
  };

  const requestUpgrade = async (plan: string) => {
    if (!session?.tenantId) return;
    if (!iAmOwner) {
      pushToast(
        'Only the workspace Owner can request plan upgrades. Ask the Owner or transfer ownership first.',
        { title: 'Owner required', tone: 'warn' },
      );
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/platform/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create-checkout',
          tenantId: session.tenantId,
          plan,
          billingCycle: 'monthly',
          email: session.email,
          tenantName: session.tenantName || 'Organization',
        }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      // Fall back to durable upgrade request for operator follow-up
      await fetch('/api/platform/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request-upgrade',
          tenantId: session.tenantId,
          plan,
        }),
      }).catch(() => null);
      pushToast(
        data.message ||
          `Upgrade to ${plan} was recorded for your operator. Self-serve Stripe checkout is not configured on this install.`,
        { title: 'Upgrade requested', tone: 'ok', requestId },
      );
    } catch {
      pushToast('Could not start the upgrade flow. Try again later.', {
        title: 'Upgrade failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const saveResidency = async () => {
    if (!session?.tenantId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/platform/data-residency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'configure',
          tenantId: session.tenantId,
          primaryRegion: region,
        }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not update data residency.', {
          title: 'Update failed',
          tone: 'danger',
          requestId,
        });
      } else {
        pushToast('Your preferred data region has been recorded for this workspace.', {
          title: 'Residency updated',
          tone: 'ok',
          requestId,
        });
      }
    } catch {
      pushToast('A network error occurred while updating residency.', {
        title: 'Update failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const exportAudit = async () => {
    if (!session?.tenantId) return;
    setExporting(true);
    try {
      const res = await fetch(
        `/api/platform/audit?action=export&format=csv&tenantId=${encodeURIComponent(session.tenantId)}`,
      );
      const requestId = extractRequestId(res);
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const filename = `audit-${session.tenantId}-${new Date().toISOString().slice(0, 10)}.csv`;

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        pushToast(data.error || 'Could not export audit events.', {
          title: 'Export failed',
          tone: 'danger',
          requestId: requestId || data.requestId || null,
        });
        return;
      }

      if (contentType.includes('text/csv') || contentType.includes('application/csv')) {
        const text = await res.text();
        const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const data = await res.json().catch(() => null);
        const rows: unknown[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.rows)
            ? data.rows
            : Array.isArray(data?.events)
              ? data.events
              : Array.isArray(data?.logs)
                ? data.logs
                : [];
        if (!rows.length) {
          downloadCsv(filename, [['message'], ['No audit events available for export']]);
        } else {
          const keys = Object.keys(rows[0] as Record<string, unknown>);
          const csvRows = [
            keys,
            ...rows.map((row) =>
              keys.map((k) => {
                const v = (row as Record<string, unknown>)[k];
                if (v == null) return '';
                if (typeof v === 'object') return JSON.stringify(v);
                return String(v);
              }),
            ),
          ];
          downloadCsv(filename, csvRows);
        }
      }

      pushToast('Audit CSV downloaded for this workspace.', {
        title: 'Export ready',
        tone: 'ok',
        requestId,
      });
    } catch {
      pushToast('A network error occurred while exporting audit logs.', {
        title: 'Export failed',
        tone: 'danger',
      });
    } finally {
      setExporting(false);
    }
  };

  if (sessionLoading || !session) return <PortalLoading />;

  const tabs: Array<{ id: Tab; label: string; icon: typeof Shield }> = [
    { id: 'team', label: pt('enterprise.tab.team'), icon: Users },
    { id: 'sso', label: pt('enterprise.tab.sso'), icon: Shield },
    { id: 'sessions', label: pt('enterprise.tab.sessions'), icon: MonitorSmartphone },
    { id: 'network', label: pt('enterprise.tab.network'), icon: Network },
    { id: 'billing', label: pt('enterprise.tab.billing'), icon: CreditCard },
    { id: 'residency', label: pt('enterprise.tab.residency'), icon: Globe2 },
    { id: 'audit', label: pt('enterprise.tab.audit'), icon: FileDown },
  ];

  const ownerMember = members.find((m) => m.isOwner);

  const inviteAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!iAmOwner) return;
    setSaving(true);
    try {
      const res = await fetch('/api/platform/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'invite-admin',
          name: inviteName,
          email: inviteEmail,
        }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not invite admin.', {
          title: 'Invite failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      setInviteName('');
      setInviteEmail('');
      const emailSent = !!data.emailSent;
      if (emailSent) {
        pushToast(
          `An activation email was sent to ${data.member?.email || inviteEmail}. They will open the link, set their password, then sign in to the workspace portal.`,
          { title: 'Invitation sent', tone: 'ok', requestId },
        );
      } else {
        setNotice({
          title: 'Invitation ready',
          body: 'Email delivery is not set up on this install yet. Copy the secure activation link below and share it privately with your teammate. They will set their own password on that page.',
          link: data.acceptUrl,
          linkHint: 'Share this link only with the invited person',
        });
      }
      await loadTeam();
    } catch {
      pushToast('Network error while inviting admin.', {
        title: 'Invite failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const runTeamAction = async (action: string, payload: Record<string, unknown>) => {
    if (!iAmOwner) return;
    setSaving(true);
    try {
      const res = await fetch('/api/platform/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not update team.', {
          title: 'Action failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      if (data.team?.members) setMembers(data.team.members);
      else await loadTeam();
      if (action === 'resend-invite') {
        if (data.emailSent) {
          pushToast('A new activation email was sent to your teammate.', {
            title: 'Invitation resent',
            tone: 'ok',
            requestId,
          });
        } else {
          setNotice({
            title: 'New activation link ready',
            body: 'Email delivery is not set up on this install yet. Copy the secure link below and share it privately with your teammate.',
            link: data.acceptUrl,
            linkHint: 'Share this link only with the invited person',
          });
        }
      } else if (action === 'remove-member') {
        pushToast('Member removed from this workspace.', {
          title: 'Member removed',
          tone: 'ok',
          requestId,
        });
      } else if (action === 'set-active') {
        pushToast(
          payload.isActive ? 'Member reactivated.' : 'Member deactivated.',
          { title: 'Access updated', tone: 'ok', requestId },
        );
      } else if (action === 'update-member') {
        pushToast('Member details saved.', { title: 'Saved', tone: 'ok', requestId });
      }
      setEditingId(null);
    } catch {
      pushToast('Network error while updating team.', {
        title: 'Action failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  };

  const askConfirm = (state: Exclude<ConfirmState, null>) => {
    setConfirm(state);
  };

  const revokeSession = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/platform/sessions?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not revoke session.', {
          title: 'Revoke failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      pushToast('Session revoked.', { title: 'Session revoked', tone: 'ok', requestId });
      await loadSessions();
    } catch {
      pushToast('Network error while revoking session.', {
        title: 'Revoke failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  };

  const revokeSessionsBulk = async (action: 'revoke-others' | 'revoke-all') => {
    setSaving(true);
    try {
      const res = await fetch('/api/platform/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not revoke sessions.', {
          title: 'Revoke failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      pushToast(
        action === 'revoke-all'
          ? 'All sessions were revoked. You may need to sign in again.'
          : 'Other sessions were revoked.',
        { title: 'Sessions updated', tone: 'ok', requestId },
      );
      if (action === 'revoke-all') {
        window.location.href = '/login?redirect=/portal';
        return;
      }
      await loadSessions();
    } catch {
      pushToast('Network error while revoking sessions.', {
        title: 'Revoke failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  };

  const addIpEntry = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCidr.trim() || !session?.tenantId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/platform/ip-allowlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: session.tenantId,
          cidr: newCidr.trim(),
          label: newCidrLabel.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not add IP / CIDR.', {
          title: 'Add failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      setNewCidr('');
      setNewCidrLabel('');
      pushToast('IP allowlist entry added.', { title: 'Allowlist updated', tone: 'ok', requestId });
      await loadIpAllowlist();
    } catch {
      pushToast('Network error while updating allowlist.', {
        title: 'Add failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const removeIpEntry = async (id: string) => {
    if (!session?.tenantId) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/platform/ip-allowlist?tenantId=${encodeURIComponent(session.tenantId)}&id=${encodeURIComponent(id)}`,
        { method: 'DELETE' },
      );
      const data = await res.json().catch(() => ({}));
      const requestId = extractRequestId(res) || data.requestId || null;
      if (!res.ok) {
        pushToast(data.error || 'Could not remove entry.', {
          title: 'Remove failed',
          tone: 'danger',
          requestId,
        });
        return;
      }
      pushToast('Allowlist entry removed.', { title: 'Allowlist updated', tone: 'ok', requestId });
      await loadIpAllowlist();
    } catch {
      pushToast('Network error while removing entry.', {
        title: 'Remove failed',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  };

  const doTransfer = async () => {
    if (!iAmOwner || !transferToId) return;
    const target = members.find((m) => m.id === transferToId);
    const requireText = target?.email || target?.name || 'TRANSFER';
    askConfirm({
      title: 'Transfer ownership',
      body: `Transfer ownership to ${target?.name || 'this member'} (${target?.email || 'unknown'})? You will become a Tenant Admin. This cannot be undone without their cooperation.`,
      confirmLabel: 'Transfer ownership',
      tone: 'danger',
      requireText,
      onConfirm: async () => {
        setSaving(true);
        try {
          const res = await fetch('/api/platform/team', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'transfer-ownership', toUserId: transferToId }),
          });
          const data = await res.json().catch(() => ({}));
          const requestId = extractRequestId(res) || data.requestId || null;
          if (!res.ok) {
            pushToast(data.error || 'Could not transfer ownership.', {
              title: 'Transfer failed',
              tone: 'danger',
              requestId,
            });
            return;
          }
          pushToast(
            `${target?.name || 'Member'} is now the Owner across Portal, ATS, and HRMS. Billing authority moved with ownership.`,
            { title: 'Ownership transferred', tone: 'ok', requestId },
          );
          setTransferToId('');
          await loadTeam();
        } catch {
          pushToast('Network error while transferring ownership.', {
            title: 'Transfer failed',
            tone: 'danger',
          });
        } finally {
          setSaving(false);
          setConfirm(null);
        }
      },
    });
  };

  return (
    <PortalShell
      title={pt('enterprise.title')}
      subtitle={pt('enterprise.subtitle')}
      session={session}
      onLogout={logout}
    >
      <EntToastStack toasts={toasts} onDismiss={dismissToast} variant="ws" />
      <EntConfirmModal
        open={!!confirm}
        title={confirm?.title || ''}
        body={confirm?.body || ''}
        confirmLabel={confirm?.confirmLabel}
        tone={confirm?.tone}
        requireText={confirm?.requireText}
        busy={saving}
        variant="ws"
        onCancel={() => !saving && setConfirm(null)}
        onConfirm={async () => {
          if (confirm) await confirm.onConfirm();
        }}
      />
      <PortalNoticeModal
        open={!!notice}
        title={notice?.title || ''}
        body={notice?.body || ''}
        link={notice?.link}
        linkHint={notice?.linkHint}
        onClose={() => setNotice(null)}
      />

      <div
        className="flex flex-wrap gap-2 mb-6 border-b pb-4"
        style={{ borderColor: 'var(--ws-border)' }}
      >
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`ws-btn inline-flex items-center gap-2 text-sm ${
              tab === id ? 'is-active' : ''
            }`}
            style={
              tab === id
                ? {
                    borderColor: 'var(--ws-border-strong)',
                    background: 'var(--ws-accent-soft)',
                    color: 'var(--ws-accent)',
                  }
                : { color: 'var(--ws-fg-muted)' }
            }
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {!session.tenantId ? (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-5 py-4 text-sm text-amber-100/90">
          {pt('enterprise.noTenant')}
        </div>
      ) : loading ? (
        <EntSkeleton rows={8} />
      ) : tab === 'team' ? (
        <div className="space-y-5 max-w-3xl">
          <div className="ws-card p-5">
            <div className="flex items-start gap-3 mb-4">
              <Crown className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--ws-warn)' }} />
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>
                  {pt('enterprise.team.ownerTitle')}
                </p>
                <p className="text-xs mt-1 leading-relaxed ws-muted">
                  {pt('enterprise.team.ownerDescription')}
                </p>
              </div>
            </div>
            {ownerMember ? (
              <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-4 py-3">
                <p className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>
                  {ownerMember.name}
                </p>
                <p className="text-xs ws-muted">{ownerMember.email}</p>
              </div>
            ) : (
              <p className="text-xs ws-muted">Owner is being resolved…</p>
            )}
          </div>

          <div className="ws-card p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>
                {pt('enterprise.team.members')}
              </h3>
              <span className="text-[11px] ws-muted">{members.length} total</span>
            </div>
            <ul className="divide-y" style={{ borderColor: 'var(--ws-border)' }}>
              {members.map((m) => (
                <li
                  key={m.id}
                  className="py-3 space-y-2"
                  style={{ borderColor: 'var(--ws-border)' }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {editingId === m.id ? (
                        <div className="flex flex-wrap gap-2">
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="ws-input flex-1 min-w-[10rem] text-sm"
                          />
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              void runTeamAction('update-member', {
                                memberId: m.id,
                                name: editName,
                              })
                            }
                            className="ws-btn ws-btn-primary text-xs font-semibold"
                          >
                            {pt('common.save')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="ws-btn text-xs"
                          >
                            {pt('common.cancel')}
                          </button>
                        </div>
                      ) : (
                        <>
                          <p
                            className="text-sm font-medium truncate"
                            style={{ color: 'var(--ws-fg)' }}
                          >
                            {m.name}
                          </p>
                          <p className="text-xs truncate ws-muted">{m.email}</p>
                        </>
                      )}
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border ${
                            m.isOwner
                              ? 'border-amber-500/30 text-amber-200 bg-amber-500/10'
                              : ''
                          }`}
                          style={
                            m.isOwner
                              ? undefined
                              : {
                                  borderColor: 'var(--ws-border)',
                                  color: 'var(--ws-fg-muted)',
                                  background: 'var(--ws-bg-muted)',
                                }
                          }
                        >
                          {m.roleLabel}
                        </span>
                        {!m.isActive && (
                          <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border border-red-500/30 text-red-300">
                            Inactive
                          </span>
                        )}
                        {m.invitePending && (
                          <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border border-sky-500/30 text-sky-300">
                            Invite pending
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {iAmOwner && !m.isOwner && (
                    <div className="flex flex-wrap gap-2">
                      {editingId !== m.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(m.id);
                            setEditName(m.name);
                          }}
                          className="text-[11px] font-semibold"
                          style={{ color: 'var(--ws-fg-muted)' }}
                        >
                          Edit name
                        </button>
                      )}
                      {m.invitePending && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void runTeamAction('resend-invite', { memberId: m.id })}
                          className="text-[11px] font-semibold text-sky-300 hover:text-sky-200"
                        >
                          Resend invite
                        </button>
                      )}
                      {m.isActive ? (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            askConfirm({
                              title: 'Deactivate member',
                              body: `Deactivate ${m.name}? They will lose portal, ATS, and HRMS access.`,
                              confirmLabel: 'Deactivate',
                              tone: 'danger',
                              onConfirm: () =>
                                runTeamAction('set-active', {
                                  memberId: m.id,
                                  isActive: false,
                                }),
                            })
                          }
                          className="text-[11px] font-semibold hover:text-amber-200"
                          style={{ color: 'var(--ws-fg-muted)' }}
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            void runTeamAction('set-active', { memberId: m.id, isActive: true })
                          }
                          className="text-[11px] font-semibold hover:text-emerald-200"
                          style={{ color: 'var(--ws-fg-muted)' }}
                        >
                          Reactivate
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          askConfirm({
                            title: 'Remove member',
                            body: `Remove ${m.name} (${m.email}) from this workspace? They will be deactivated across the suite.`,
                            confirmLabel: 'Remove member',
                            tone: 'danger',
                            requireText: m.email || m.name,
                            onConfirm: () =>
                              runTeamAction('remove-member', { memberId: m.id }),
                          })
                        }
                        className="text-[11px] font-semibold hover:text-red-200"
                        style={{ color: 'var(--ws-danger)' }}
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {iAmOwner && (
            <>
              <form onSubmit={inviteAdmin} className="ws-card p-5 space-y-3">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>
                  Invite Tenant Admin
                </h3>
                <p className="text-xs leading-relaxed ws-muted">
                  Sends an email invitation link. They set their own password, then get Portal + ATS
                  Admin + HRMS HR Admin access. Does not grant ownership.
                </p>
                {!smtpConfigured && (
                  <p className="text-xs text-amber-200/90 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2">
                    Automatic email is not configured on this install yet. You can still invite
                    teammates — after inviting, copy the activation link and share it privately.
                    Your operator can enable outbound email in the install settings when ready.
                  </p>
                )}
                <input
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Full name"
                  required
                  className="ws-input"
                />
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Work email"
                  required
                  className="ws-input"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 ws-btn ws-btn-primary text-sm font-semibold disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Send invite
                </button>
              </form>

              <div className="ws-card p-5 space-y-3">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>
                  Transfer ownership
                </h3>
                <p className="text-xs ws-muted">
                  Moves Owner across Portal, ATS, and HRMS. You become Tenant Admin. Invitee must
                  have activated their account first.
                </p>
                <select
                  value={transferToId}
                  onChange={(e) => setTransferToId(e.target.value)}
                  className="ws-input"
                >
                  <option value="">Select member…</option>
                  {members
                    .filter((m) => !m.isOwner && m.isActive && !m.invitePending)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.email})
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  disabled={saving || !transferToId}
                  onClick={() => void doTransfer()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-500/40 text-amber-100 text-sm font-semibold hover:bg-amber-500/10 disabled:opacity-50"
                >
                  Transfer ownership
                </button>
              </div>
            </>
          )}
        </div>
      ) : tab === 'sso' ? (
        <div className="max-w-xl space-y-5">
          <form onSubmit={saveSso} className="space-y-5">
            <div className="ws-card p-5 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="ws-muted">{pt('common.status')}</span>
                <span
                  className="font-semibold uppercase tracking-wide"
                  style={{
                    color:
                      ssoConfigured && ssoEnabled
                        ? 'var(--ws-ok)'
                        : ssoConfigured
                          ? 'var(--ws-warn)'
                          : 'var(--ws-fg-muted)',
                  }}
                >
                  {ssoConfigured
                    ? ssoEnabled
                      ? pt('common.enabled')
                      : pt('common.configured')
                    : pt('common.notConfigured')}
                </span>
              </div>
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>
                    {pt('enterprise.sso.enable')}
                  </p>
                  <p className="text-xs mt-0.5 ws-muted">
                    {pt('enterprise.sso.enableHint')}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={ssoEnabled}
                  onChange={(e) => setSsoEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border"
                  style={{ borderColor: 'var(--ws-border)', accentColor: 'var(--ws-accent)' }}
                />
              </label>
              <div>
                <label
                  className="block text-xs font-semibold mb-1.5"
                  style={{ color: 'var(--ws-fg-muted)' }}
                >
                  {pt('common.provider')}
                </label>
                <select
                  value={ssoProvider}
                  onChange={(e) => setSsoProvider(e.target.value)}
                  className="ws-input"
                >
                  <option value="saml">SAML 2.0</option>
                  <option value="oidc">OpenID Connect</option>
                  <option value="google">Google Workspace</option>
                  <option value="microsoft">Microsoft Entra ID</option>
                  <option value="okta">Okta</option>
                </select>
              </div>
              <div>
                <label
                  className="block text-xs font-semibold mb-1.5"
                  style={{ color: 'var(--ws-fg-muted)' }}
                >
                  {pt('enterprise.sso.domain')}
                </label>
                <input
                  value={ssoDomain}
                  onChange={(e) => setSsoDomain(e.target.value)}
                  placeholder="company.com"
                  className="ws-input"
                />
              </div>
              {ssoProvider === 'saml' ? (
                <div>
                  <label
                    className="block text-xs font-semibold mb-1.5"
                    style={{ color: 'var(--ws-fg-muted)' }}
                  >
                    SAML metadata URL
                  </label>
                  <input
                    value={metadataUrl}
                    onChange={(e) => setMetadataUrl(e.target.value)}
                    placeholder="https://idp.example.com/metadata"
                    className="ws-input"
                  />
                  <p className="text-[11px] mt-1 ws-muted">
                    Used for live IdP handshake tests. Must be an absolute https URL.
                  </p>
                </div>
              ) : (
                <div>
                  <label
                    className="block text-xs font-semibold mb-1.5"
                    style={{ color: 'var(--ws-fg-muted)' }}
                  >
                    OIDC discovery URL
                  </label>
                  <input
                    value={discoveryUrl}
                    onChange={(e) => setDiscoveryUrl(e.target.value)}
                    placeholder="https://issuer.example.com/.well-known/openid-configuration"
                    className="ws-input"
                  />
                  <p className="text-[11px] mt-1 ws-muted">
                    Optional for Google / Microsoft / Okta (inferred when blank). Required for custom
                    OIDC.
                  </p>
                </div>
              )}
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>
                    {pt('enterprise.sso.autoProvision')}
                  </p>
                  <p className="text-xs mt-0.5 ws-muted">
                    {pt('enterprise.sso.autoProvisionHint')}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={autoProvision}
                  onChange={(e) => setAutoProvision(e.target.checked)}
                  className="h-4 w-4 rounded border"
                  style={{ borderColor: 'var(--ws-border)', accentColor: 'var(--ws-accent)' }}
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 ws-btn ws-btn-primary text-sm font-semibold disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {pt('enterprise.sso.save')}
              </button>
              <button
                type="button"
                disabled={testingSso || saving}
                onClick={() => void testSsoConnection()}
                className="inline-flex items-center gap-2 ws-btn text-sm font-semibold disabled:opacity-50"
              >
                {testingSso && <Loader2 className="w-4 h-4 animate-spin" />}
                {pt('common.testConnection')}
              </button>
            </div>
          </form>

          <div className="ws-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>
                {pt('enterprise.sso.scimTitle')}
              </h3>
              <span
                className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border"
                style={{
                  borderColor: 'var(--ws-border)',
                  color:
                    scimOverall === 'active'
                      ? 'var(--ws-ok)'
                      : scimOverall === 'partial'
                        ? 'var(--ws-warn)'
                        : 'var(--ws-fg-muted)',
                }}
              >
                {scimLoading ? '…' : scimOverall || 'unknown'}
              </span>
            </div>
            <p className="text-xs leading-relaxed ws-muted">
              {pt('enterprise.sso.scimDescription')}
            </p>
            {scimLoading ? (
              <EntSkeleton rows={2} />
            ) : (
              <ul className="space-y-2">
                {(['ATS', 'HRMS'] as const).map((app) => {
                  const row = scimApps.find((a) => a.app === app);
                  const connected = !!(row && (row.enabled || row.hasToken || row.status === 'connected'));
                  return (
                    <li key={app} className="ws-list-row text-sm !py-2">
                      <span
                        className="ws-badge"
                        style={{
                          color: connected ? 'var(--ws-ok)' : 'var(--ws-fg-muted)',
                        }}
                      >
                        {app}
                      </span>
                      <span className="text-xs ws-muted flex-1">
                        {row
                          ? connected
                            ? pt('enterprise.sso.scimActive')
                            : row.status || pt('common.notConfigured')
                          : pt('common.notConfigured')}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="text-xs" style={{ color: 'var(--ws-fg-muted)' }}>
              <Link href="/portal/integrations" className="underline underline-offset-2 hover:opacity-90">
                Configure in ATS/HRMS integrations
              </Link>
            </p>
          </div>
        </div>
      ) : tab === 'sessions' ? (
        <div className="max-w-xl space-y-5">
          <div className="ws-card p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>
                  {pt('enterprise.sessions.title')}
                </h3>
                <p className="text-xs mt-1 ws-muted">
                  {pt('enterprise.sessions.description')}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving || sessionsUnavailable}
                  onClick={() =>
                    askConfirm({
                      title: 'Revoke other sessions',
                      body: 'Sign out every other device while keeping this browser signed in?',
                      confirmLabel: 'Revoke others',
                      tone: 'danger',
                      onConfirm: () => revokeSessionsBulk('revoke-others'),
                    })
                  }
                  className="ws-btn text-xs font-semibold disabled:opacity-50"
                >
                  {pt('common.revoke')}
                </button>
                <button
                  type="button"
                  disabled={saving || sessionsUnavailable}
                  onClick={() =>
                    askConfirm({
                      title: 'Revoke all sessions',
                      body: 'Sign out every device including this one? You will need to sign in again.',
                      confirmLabel: 'Revoke all',
                      tone: 'danger',
                      requireText: 'REVOKE',
                      onConfirm: () => revokeSessionsBulk('revoke-all'),
                    })
                  }
                  className="ws-btn text-xs font-semibold disabled:opacity-50"
                  style={{ color: 'var(--ws-danger)' }}
                >
                  {pt('common.signOutEverywhere')}
                </button>
              </div>
            </div>
            {sessionsLoading ? (
              <EntSkeleton rows={4} />
            ) : sessionsUnavailable || sessions.length === 0 ? (
              <div className="rounded-xl border px-4 py-6 text-center" style={{ borderColor: 'var(--ws-border)' }}>
                <MonitorSmartphone
                  className="w-8 h-8 mx-auto mb-2"
                  style={{ color: 'var(--ws-fg-subtle)' }}
                />
                <p className="text-sm font-medium" style={{ color: 'var(--ws-fg)' }}>
                  {sessionsUnavailable
                    ? 'Session management unavailable'
                    : pt('enterprise.sessions.empty')}
                </p>
                <p className="text-xs mt-1 ws-muted">
                  {sessionsUnavailable
                    ? 'The sessions API is not enabled on this install yet.'
                    : 'When devices sign in, they will appear here.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y" style={{ borderColor: 'var(--ws-border)' }}>
                {sessions.map((s) => (
                  <li
                    key={s.id}
                    className="py-3 flex items-start justify-between gap-3"
                    style={{ borderColor: 'var(--ws-border)' }}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--ws-fg)' }}>
                        {s.label || s.device || s.userAgent || 'Session'}
                        {s.current ? (
                          <span className="ml-2 text-[10px] uppercase tracking-wide font-bold text-emerald-300">
                            Current
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs ws-muted truncate">
                        {[s.ip, s.lastSeenAt ? `Last seen ${new Date(s.lastSeenAt).toLocaleString()}` : null]
                          .filter(Boolean)
                          .join(' · ') || s.id}
                      </p>
                    </div>
                    {!s.current && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          askConfirm({
                            title: 'Revoke session',
                            body: 'Revoke this session? That device will need to sign in again.',
                            confirmLabel: 'Revoke',
                            tone: 'danger',
                            onConfirm: () => revokeSession(s.id),
                          })
                        }
                        className="text-[11px] font-semibold shrink-0"
                        style={{ color: 'var(--ws-danger)' }}
                      >
                        Revoke
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : tab === 'network' ? (
        <div className="max-w-xl space-y-5">
          <div className="ws-card p-5 space-y-4">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>
              {pt('enterprise.network.allowlistTitle')}
            </h3>
            <p className="text-xs leading-relaxed ws-muted">
              {pt('enterprise.network.allowlistDescription')}
            </p>
            {ipLoading ? (
              <EntSkeleton rows={3} />
            ) : ipUnavailable ? (
              <div className="rounded-xl border px-4 py-6 text-center" style={{ borderColor: 'var(--ws-border)' }}>
                <Network className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--ws-fg-subtle)' }} />
                <p className="text-sm font-medium" style={{ color: 'var(--ws-fg)' }}>
                  Network controls unavailable
                </p>
                <p className="text-xs mt-1 ws-muted">
                  The IP allowlist API is not enabled on this install yet.
                </p>
              </div>
            ) : (
              <>
                <ul className="divide-y" style={{ borderColor: 'var(--ws-border)' }}>
                  {ipEntries.length === 0 ? (
                    <li className="py-3 text-xs ws-muted">{pt('enterprise.network.empty')}</li>
                  ) : (
                    ipEntries.map((entry) => (
                      <li
                        key={entry.id}
                        className="py-3 flex items-center justify-between gap-3"
                        style={{ borderColor: 'var(--ws-border)' }}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-mono font-medium truncate" style={{ color: 'var(--ws-fg)' }}>
                            {entry.cidr}
                          </p>
                          {entry.label ? (
                            <p className="text-xs ws-muted truncate">{entry.label}</p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            askConfirm({
                              title: 'Remove allowlist entry',
                              body: `Remove ${entry.cidr} from the allowlist?`,
                              confirmLabel: 'Remove',
                              tone: 'danger',
                              onConfirm: () => removeIpEntry(entry.id),
                            })
                          }
                          className="text-[11px] font-semibold shrink-0"
                          style={{ color: 'var(--ws-danger)' }}
                        >
                          Remove
                        </button>
                      </li>
                    ))
                  )}
                </ul>
                <form onSubmit={addIpEntry} className="space-y-3 pt-2">
                  <input
                    value={newCidr}
                    onChange={(e) => setNewCidr(e.target.value)}
                    placeholder="IP or CIDR (e.g. 203.0.113.10 or 10.0.0.0/8)"
                    required
                    className="ws-input"
                  />
                  <input
                    value={newCidrLabel}
                    onChange={(e) => setNewCidrLabel(e.target.value)}
                    placeholder="Label (optional)"
                    className="ws-input"
                  />
                  <button
                    type="submit"
                    disabled={saving || !newCidr.trim()}
                    className="inline-flex items-center gap-2 ws-btn ws-btn-primary text-sm font-semibold disabled:opacity-50"
                  >
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    Add entry
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      ) : tab === 'billing' ? (
        <div className="space-y-4 max-w-3xl">
          <div className="ws-card p-5 grid sm:grid-cols-3 gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wide font-semibold ws-muted">
                {pt('common.plan')}
              </p>
              <p className="text-lg font-semibold mt-1" style={{ color: 'var(--ws-fg)' }}>
                {billing.plan}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide font-semibold ws-muted">
                {pt('common.status')}
              </p>
              <p className="text-lg font-semibold mt-1 capitalize" style={{ color: 'var(--ws-fg)' }}>
                {billing.status}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide font-semibold ws-muted">
                {pt('enterprise.billing.seatLimit')}
              </p>
              <p className="text-lg font-semibold mt-1" style={{ color: 'var(--ws-fg)' }}>
                {billing.seatLimit != null ? billing.seatLimit : '—'}
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-xs text-amber-100/90">
            <span className="font-semibold">{pt('enterprise.billing.ownerLabel')} </span>
            {ownerMember
              ? `${ownerMember.name} (${ownerMember.email})`
              : pt('enterprise.billing.resolving')}
            . {pt('enterprise.billing.ownerOnly')}
          </div>
          {billing.renewsAt && (
            <p className="text-xs ws-muted">Current period ends {billing.renewsAt}.</p>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            {plans
              .filter((p) => p.plan !== 'FREE')
              .map((p) => (
                <div key={p.plan} className="ws-card p-4 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>
                      {p.name}
                    </h3>
                    {billing.plan === p.plan && (
                      <span
                        className="text-[10px] font-bold uppercase"
                        style={{ color: 'var(--ws-accent)' }}
                      >
                        Current
                      </span>
                    )}
                  </div>
                  <p className="text-xs flex-1 ws-muted">{p.description}</p>
                  <p className="text-sm mt-3 mb-3" style={{ color: 'var(--ws-fg)' }}>
                    {p.monthlyPrice === 0 ? 'Custom' : `${p.monthlyPrice}/mo`}
                  </p>
                  <button
                    type="button"
                    disabled={saving || billing.plan === p.plan}
                    onClick={() => requestUpgrade(p.plan)}
                    className="w-full ws-btn ws-btn-primary text-xs font-semibold disabled:opacity-40"
                  >
                    {billing.plan === p.plan ? 'Current plan' : `Request ${p.name}`}
                  </button>
                </div>
              ))}
          </div>
          <p className="text-xs ws-muted">
            Free workspaces do not generate invoices. Paid plans are fulfilled by your platform
            operator or Stripe when configured.
          </p>
        </div>
      ) : tab === 'audit' ? (
        <div className="max-w-xl space-y-5">
          <div className="ws-card p-5 space-y-4">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--ws-fg)' }}>
              {pt('enterprise.audit.title')}
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--ws-fg-muted)' }}>
              {pt('enterprise.audit.description')}
            </p>
            <p className="text-xs ws-muted">
              {pt('enterprise.audit.retentionNote')}
            </p>
            <button
              type="button"
              disabled={exporting}
              onClick={() => void exportAudit()}
              className="inline-flex items-center gap-2 ws-btn ws-btn-primary text-sm font-semibold disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              {pt('enterprise.audit.export')}
            </button>
          </div>
        </div>
      ) : tab === 'residency' ? (
        <div className="max-w-xl space-y-5">
          <div className="ws-card p-5 space-y-4">
            <p className="text-sm" style={{ color: 'var(--ws-fg-muted)' }}>
              {pt('enterprise.residency.description')}
            </p>
            <div className="space-y-2">
              {regions.map((r) => (
                <label
                  key={r.id}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer"
                  style={
                    region === r.id
                      ? {
                          borderColor: 'var(--ws-border-strong)',
                          background: 'var(--ws-accent-soft)',
                        }
                      : { borderColor: 'var(--ws-border)' }
                  }
                >
                  <input
                    type="radio"
                    name="region"
                    checked={region === r.id}
                    onChange={() => setRegion(r.id)}
                    className="sr-only"
                  />
                  <CheckCircle2
                    className="w-4 h-4 shrink-0"
                    style={{
                      color: region === r.id ? 'var(--ws-accent)' : 'var(--ws-fg-subtle)',
                    }}
                  />
                  <div className="min-w-0">
                    <span
                      className="text-sm font-medium block"
                      style={{ color: 'var(--ws-fg)' }}
                    >
                      {r.name}
                    </span>
                    {r.location && (
                      <span className="text-[11px] ws-muted">
                        {r.location}
                        {r.gdprCompliant ? ' · GDPR' : ''}
                      </span>
                    )}
                  </div>
                </label>
              ))}
            </div>
          </div>
          <button
            type="button"
            disabled={saving || regions.length === 0}
            onClick={saveResidency}
            className="inline-flex items-center gap-2 ws-btn ws-btn-primary text-sm font-semibold disabled:opacity-50"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {pt('enterprise.residency.save')}
          </button>
        </div>
      ) : null}
    </PortalShell>
  );
}

export default function EnterpriseSettingsPage() {
  return (
    <Suspense fallback={<PortalLoading />}>
      <EnterpriseSettingsInner />
    </Suspense>
  );
}
